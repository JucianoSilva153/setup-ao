using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using SetupsAO.Domain.Catalogo;
using SetupsAO.Domain.Identidade;
using SetupsAO.Domain.Setups;

namespace SetupsAO.Infrastructure;

/// <summary>
/// DbContext partilhado do monólito modular (EF Core + Npgsql).
/// Centraliza a persistência de todas as entidades de domínio e das tabelas
/// do ASP.NET Core Identity (herdado de <see cref="IdentityDbContext{TUser}"/>).
/// O DbContext conhece as entidades de todos os módulos; os módulos de domínio
/// não se referenciam entre si — as relações são definidas aqui por IDs escalares.
/// </summary>
public sealed class SetupsAoDbContext : IdentityDbContext<User, IdentityRole<Guid>, Guid>
{
    public SetupsAoDbContext(DbContextOptions<SetupsAoDbContext> options)
        : base(options)
    {
    }

    // Modulo Identidade (tabela AspNetUsers gerida pelo Identity)
    // (DbSet<User> herdado de IdentityDbContext)

    // Modulo Setups
    public DbSet<Setup> Setups => Set<Setup>();
    public DbSet<SetupVersion> SetupVersions => Set<SetupVersion>();
    public DbSet<Item> Items => Set<Item>();
    public DbSet<Comment> Comments => Set<Comment>();
    public DbSet<Reaction> Reactions => Set<Reaction>();
    public DbSet<Bookmark> Bookmarks => Set<Bookmark>();
    public DbSet<Collection> Collections => Set<Collection>();

    // Modulo Catalogo
    public DbSet<Product> Products => Set<Product>();
    public DbSet<ProductCategory> ProductCategories => Set<ProductCategory>();
    public DbSet<Brand> Brands => Set<Brand>();
    public DbSet<Store> Stores => Set<Store>();
    public DbSet<Acquisition> Acquisitions => Set<Acquisition>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // Configuração base do Identity (tabelas AspNet*, incluindo passkeys
        // do WebAuthN do .NET 10). Deve vir primeiro.
        base.OnModelCreating(modelBuilder);

        modelBuilder.HasPostgresExtension("pg_trgm");

        ConfigureSetups(modelBuilder);
        ConfigureCatalogo(modelBuilder);
    }

    private static void ConfigureSetups(ModelBuilder b)
    {
        var setup = b.Entity<Setup>();
        setup.ToTable("setups");
        setup.HasKey(x => x.Id);

        // Relação 1:1 Setup ↔ User (um setup lógico por utilizador).
        setup.HasIndex(x => x.UserId).IsUnique();
        setup.HasOne<User>().WithOne()
            .HasForeignKey<Setup>(x => x.UserId)
            .IsRequired();

        // Soft delete.
        setup.HasQueryFilter(x => x.DeletedAt == null);

        var version = b.Entity<SetupVersion>();
        version.ToTable("setup_versions");
        version.HasKey(x => x.Id);

        // Relação Setup 1:N SetupVersion. Sem FK para uma versão anterior —
        // o histórico reconstrói-se por (SetupId, CreatedAt).
        version.HasIndex(x => x.SetupId);
        version.HasIndex(x => new { x.SetupId, x.CreatedAt });
        // Índice composto para os filtros combináveis do feed (Fase 4).
        version.HasIndex(x => new { x.Category, x.TotalBudget });

        // Tags como array de texto (PostgreSQL text[]).
        version.Property(x => x.Tags).HasColumnType("text[]");

        version.HasOne<Setup>().WithMany()
            .HasForeignKey(x => x.SetupId)
            .IsRequired();

        // Soft delete.
        version.HasQueryFilter(x => x.DeletedAt == null);

        var item = b.Entity<Item>();
        item.ToTable("items");
        item.HasKey(x => x.Id);
        item.HasIndex(x => x.ProductId);

        item.HasOne<SetupVersion>().WithMany()
            .HasForeignKey(x => x.SetupVersionId)
            .IsRequired();
        item.HasOne<Product>().WithMany()
            .HasForeignKey(x => x.ProductId)
            .IsRequired(false);

        var comment = b.Entity<Comment>();
        comment.ToTable("comments");
        comment.HasKey(x => x.Id);

        comment.HasOne<SetupVersion>().WithMany()
            .HasForeignKey(x => x.SetupVersionId)
            .IsRequired();
        comment.HasOne<User>().WithMany()
            .HasForeignKey(x => x.UserId)
            .IsRequired();
        // Respostas (thread de um nível).
        comment.HasOne<Comment>().WithMany()
            .HasForeignKey(x => x.ParentCommentId)
            .IsRequired(false)
            .OnDelete(DeleteBehavior.Restrict);

        // Soft delete.
        comment.HasQueryFilter(x => x.DeletedAt == null);

        var reaction = b.Entity<Reaction>();
        reaction.ToTable("reactions");
        reaction.HasKey(x => x.Id);

        reaction.HasOne<SetupVersion>().WithMany()
            .HasForeignKey(x => x.SetupVersionId)
            .IsRequired();
        reaction.HasOne<User>().WithMany()
            .HasForeignKey(x => x.UserId)
            .IsRequired();

        // Constraint única por setup_version + user + type.
        reaction.HasIndex(x => new { x.SetupVersionId, x.UserId, x.Type }).IsUnique();

        var bookmark = b.Entity<Bookmark>();
        bookmark.ToTable("bookmarks");
        bookmark.HasKey(x => x.Id);

        bookmark.HasOne<SetupVersion>().WithMany()
            .HasForeignKey(x => x.SetupVersionId)
            .IsRequired();
        bookmark.HasOne<User>().WithMany()
            .HasForeignKey(x => x.UserId)
            .IsRequired();

        // Coleção N:N ↔ SetupVersion (join table implícita).
        var collection = b.Entity<Collection>();
        collection.ToTable("collections");
        collection.HasKey(x => x.Id);

        collection.HasOne<User>().WithMany()
            .HasForeignKey(x => x.UserId)
            .IsRequired();

        b.Entity<SetupVersion>()
            .HasMany<Collection>()
            .WithMany()
            .UsingEntity("collection_setup_versions");
    }

    private static void ConfigureCatalogo(ModelBuilder b)
    {
        var product = b.Entity<Product>();
        product.ToTable("products");
        product.HasKey(x => x.Id);

        // Pesquisa por similaridade (pg_trgm, soft match) — Fase 4.
        product.HasIndex(x => x.Name)
            .HasMethod("gin")
            .HasOperators("gin_trgm_ops");

        product.Property(x => x.Name).IsRequired();
        product.Property(x => x.Status).HasConversion<string>().IsRequired();

        product.HasOne<ProductCategory>().WithMany()
            .HasForeignKey(x => x.CategoryId)
            .IsRequired(false);
        product.HasOne<Brand>().WithMany()
            .HasForeignKey(x => x.BrandId)
            .IsRequired(false);

        var category = b.Entity<ProductCategory>();
        category.ToTable("product_categories");
        category.HasKey(x => x.Id);
        category.Property(x => x.Name).IsRequired();

        var brand = b.Entity<Brand>();
        brand.ToTable("brands");
        brand.HasKey(x => x.Id);
        brand.Property(x => x.Name).IsRequired();

        var store = b.Entity<Store>();
        store.ToTable("stores");
        store.HasKey(x => x.Id);
        store.Property(x => x.Name).IsRequired();

        var acquisition = b.Entity<Acquisition>();
        acquisition.ToTable("acquisitions");
        acquisition.HasKey(x => x.Id);

        // Relação 1:1 Acquisition ↔ Item.
        acquisition.HasIndex(x => x.ItemId).IsUnique();
        acquisition.HasOne<Item>().WithOne()
            .HasForeignKey<Acquisition>(x => x.ItemId)
            .IsRequired();
        acquisition.HasOne<Store>().WithMany()
            .HasForeignKey(x => x.StoreId)
            .IsRequired(false);

        acquisition.Property(x => x.PriceAmount).IsRequired();
        acquisition.Property(x => x.PriceCurrency).IsRequired();
    }
}
