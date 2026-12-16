using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using SetupsAO.Domain.Catalogo;
using SetupsAO.Domain.Identidade;
using SetupsAO.Domain.Notificacoes;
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
    public DbSet<Photo> Photos => Set<Photo>();
    public DbSet<Image> Images => Set<Image>();
    public DbSet<Comment> Comments => Set<Comment>();
    public DbSet<CommentLike> CommentLikes => Set<CommentLike>();
    public DbSet<CommentFollower> CommentFollowers => Set<CommentFollower>();
    public DbSet<Follow> Follows => Set<Follow>();
    public DbSet<Reaction> Reactions => Set<Reaction>();
    public DbSet<Bookmark> Bookmarks => Set<Bookmark>();
    public DbSet<Collection> Collections => Set<Collection>();
    public DbSet<CollectionItem> CollectionItems => Set<CollectionItem>();
    public DbSet<Report> Reports => Set<Report>();

    // Modulo Catalogo
    public DbSet<Product> Products => Set<Product>();
    public DbSet<ProductCategory> ProductCategories => Set<ProductCategory>();
    public DbSet<Brand> Brands => Set<Brand>();
    public DbSet<Store> Stores => Set<Store>();
    public DbSet<Acquisition> Acquisitions => Set<Acquisition>();
    public DbSet<AdminAuditEntry> AdminAudit => Set<AdminAuditEntry>();

    // Modulo Notificacoes
    public DbSet<Notification> Notifications => Set<Notification>();

    // Transversal
    public DbSet<IdempotencyRecord> IdempotencyRecords => Set<IdempotencyRecord>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // Configuração base do Identity (tabelas AspNet*, incluindo passkeys
        // do WebAuthN do .NET 10). Deve vir primeiro.
        base.OnModelCreating(modelBuilder);

        modelBuilder.HasPostgresExtension("pg_trgm");

        ConfigureIdentidade(modelBuilder);
        ConfigureSetups(modelBuilder);
        ConfigureSocial(modelBuilder);
        ConfigureCatalogo(modelBuilder);
        ConfigureNotificacoes(modelBuilder);

        var idem = modelBuilder.Entity<IdempotencyRecord>();
        idem.ToTable("idempotency_records");
        idem.HasKey(x => new { x.UserId, x.Key });
        idem.Property(x => x.Key).HasMaxLength(100);
        idem.Property(x => x.ResponseJson).HasColumnType("jsonb");
        idem.HasIndex(x => x.CreatedAt);
    }

    private static void ConfigureIdentidade(ModelBuilder b)
    {
        var user = b.Entity<User>();
        user.Property(x => x.Handle).HasMaxLength(30).IsRequired();
        user.HasIndex(x => x.Handle).IsUnique();
        user.Property(x => x.DisplayName).HasMaxLength(80);
        user.Property(x => x.Bio).HasMaxLength(280);
        user.Property(x => x.Location).HasMaxLength(80);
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

        var version = b.Entity<SetupVersion>();
        version.ToTable("setup_versions");
        version.HasKey(x => x.Id);

        // Relação Setup 1:N SetupVersion. Sem FK para uma versão anterior —
        // o histórico reconstrói-se por (SetupId, CreatedAt).
        version.HasIndex(x => new { x.SetupId, x.CreatedAt });
        // Número visível único por setup (rotas /handle/v3).
        version.HasIndex(x => new { x.SetupId, x.Number }).IsUnique();
        // Índice composto para os filtros combináveis do feed (Fase 4).
        version.HasIndex(x => new { x.Category, x.TotalBudget });
        // Feed por cursor (keyset em created_at, id).
        version.HasIndex(x => new { x.CreatedAt, x.Id });

        version.Property(x => x.Title).HasMaxLength(120);
        version.Property(x => x.Change).HasMaxLength(140);
        version.Property(x => x.Description).HasMaxLength(4000);
        // Tags como array de texto (PostgreSQL text[]).
        version.Property(x => x.Tags).HasColumnType("text[]");

        version.HasOne<Setup>().WithMany()
            .HasForeignKey(x => x.SetupId)
            .IsRequired();

        var image = b.Entity<Image>();
        image.ToTable("images");
        image.HasKey(x => x.Id);
        image.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
        image.HasIndex(x => x.StorageKey).IsUnique();
        image.HasIndex(x => new { x.Status, x.CreatedAt });
        image.HasOne<User>().WithMany().HasForeignKey(x => x.UserId).IsRequired();

        var photo = b.Entity<Photo>();
        photo.ToTable("photos");
        photo.HasKey(x => x.Id);
        photo.HasIndex(x => new { x.SetupVersionId, x.Position });
        photo.HasOne<SetupVersion>().WithMany().HasForeignKey(x => x.SetupVersionId).IsRequired();
        photo.HasOne<Image>().WithMany().HasForeignKey(x => x.ImageId).IsRequired()
            .OnDelete(DeleteBehavior.Restrict);

        var item = b.Entity<Item>();
        item.ToTable("items");
        item.HasKey(x => x.Id);
        item.HasIndex(x => x.ProductId);
        item.HasIndex(x => new { x.SetupVersionId, x.Position });
        item.Property(x => x.CustomName).HasMaxLength(120);
        item.Property(x => x.Category).HasMaxLength(30);

        item.HasOne<SetupVersion>().WithMany()
            .HasForeignKey(x => x.SetupVersionId)
            .IsRequired();
        item.HasOne<Product>().WithMany()
            .HasForeignKey(x => x.ProductId)
            .IsRequired(false);
        item.HasOne<Photo>().WithMany()
            .HasForeignKey(x => x.PinPhotoId)
            .IsRequired(false)
            .OnDelete(DeleteBehavior.SetNull);

        var comment = b.Entity<Comment>();
        comment.ToTable("comments");
        comment.HasKey(x => x.Id);
        comment.Property(x => x.Body).HasMaxLength(Comment.BodyMax);

        // Comentários apagados continuam a existir ("comentário removido"
        // quando tem respostas), por isso não há filtro global de soft delete.
        comment.HasIndex(x => new { x.SetupVersionId, x.CreatedAt });
        comment.HasIndex(x => x.ParentCommentId);
        comment.HasIndex(x => x.UserId);
        // Perguntas abertas (revisão 2026-12-14): índice parcial.
        comment.HasIndex(x => x.CreatedAt)
            .HasDatabaseName("IX_comments_perguntas_abertas")
            .HasFilter("\"ParentCommentId\" IS NULL AND \"HelpfulReplyId\" IS NULL AND \"DeletedAt\" IS NULL");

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
        // Resposta útil (só no comentário de topo).
        comment.HasOne<Comment>().WithMany()
            .HasForeignKey(x => x.HelpfulReplyId)
            .IsRequired(false)
            .OnDelete(DeleteBehavior.SetNull);
        // Peça da mesma versão (validado no domínio/handler).
        comment.HasOne<Item>().WithMany()
            .HasForeignKey(x => x.ItemId)
            .IsRequired(false)
            .OnDelete(DeleteBehavior.SetNull);

        var reaction = b.Entity<Reaction>();
        reaction.ToTable("reactions");
        reaction.HasKey(x => x.Id);
        reaction.Property(x => x.Type).HasMaxLength(20);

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
        bookmark.HasIndex(x => new { x.SetupVersionId, x.UserId }).IsUnique();
        bookmark.HasIndex(x => new { x.UserId, x.CreatedAt });

        bookmark.HasOne<SetupVersion>().WithMany()
            .HasForeignKey(x => x.SetupVersionId)
            .IsRequired();
        bookmark.HasOne<User>().WithMany()
            .HasForeignKey(x => x.UserId)
            .IsRequired();

        var collection = b.Entity<Collection>();
        collection.ToTable("collections");
        collection.HasKey(x => x.Id);
        collection.Property(x => x.Name).HasMaxLength(Collection.NameMax);

        collection.HasOne<User>().WithMany()
            .HasForeignKey(x => x.UserId)
            .IsRequired();

        // Junção Coleção N:N SetupVersion (mesma tabela da migração inicial).
        var colItem = b.Entity<CollectionItem>();
        colItem.ToTable("collection_setup_versions");
        colItem.HasKey(x => new { x.CollectionId, x.SetupVersionId });
        colItem.HasOne<Collection>().WithMany().HasForeignKey(x => x.CollectionId);
        colItem.HasOne<SetupVersion>().WithMany().HasForeignKey(x => x.SetupVersionId);

        var report = b.Entity<Report>();
        report.ToTable("reports");
        report.HasKey(x => x.Id);
        report.Property(x => x.TargetType).HasMaxLength(20);
        report.Property(x => x.Status).HasMaxLength(20);
        report.Property(x => x.Reason).HasMaxLength(80);
        report.Property(x => x.Details).HasMaxLength(1000);
        report.HasIndex(x => new { x.Status, x.CreatedAt });
        report.HasOne<User>().WithMany().HasForeignKey(x => x.ReporterId).IsRequired();
    }

    private static void ConfigureSocial(ModelBuilder b)
    {
        // Seguir (revisão 2026-12-14): segue-se o utilizador.
        var follow = b.Entity<Follow>();
        follow.ToTable("follows", t =>
            t.HasCheckConstraint("CK_follows_not_self", "\"FollowerId\" <> \"FollowedId\""));
        follow.HasKey(x => new { x.FollowerId, x.FollowedId });
        follow.HasIndex(x => x.FollowedId);
        follow.HasOne<User>().WithMany().HasForeignKey(x => x.FollowerId).OnDelete(DeleteBehavior.Cascade);
        follow.HasOne<User>().WithMany().HasForeignKey(x => x.FollowedId).OnDelete(DeleteBehavior.Cascade);

        var cf = b.Entity<CommentFollower>();
        cf.ToTable("comment_followers");
        cf.HasKey(x => new { x.CommentId, x.UserId });
        cf.HasOne<Comment>().WithMany().HasForeignKey(x => x.CommentId).OnDelete(DeleteBehavior.Cascade);
        cf.HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);

        var cl = b.Entity<CommentLike>();
        cl.ToTable("comment_likes");
        cl.HasKey(x => new { x.CommentId, x.UserId });
        cl.HasOne<Comment>().WithMany().HasForeignKey(x => x.CommentId).OnDelete(DeleteBehavior.Cascade);
        cl.HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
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
        product.HasIndex(x => new { x.Status, x.CreatedAt });

        product.Property(x => x.Name).HasMaxLength(120).IsRequired();
        product.Property(x => x.Status).HasConversion<string>().HasMaxLength(20).IsRequired();

        product.HasOne<ProductCategory>().WithMany()
            .HasForeignKey(x => x.CategoryId)
            .IsRequired(false);
        product.HasOne<Brand>().WithMany()
            .HasForeignKey(x => x.BrandId)
            .IsRequired(false);
        product.HasOne<Product>().WithMany()
            .HasForeignKey(x => x.MergedIntoId)
            .IsRequired(false)
            .OnDelete(DeleteBehavior.Restrict);

        var category = b.Entity<ProductCategory>();
        category.ToTable("product_categories");
        category.HasKey(x => x.Id);
        category.Property(x => x.Name).HasMaxLength(30).IsRequired();
        category.HasIndex(x => x.Name).IsUnique();
        var semente = new DateTime(2026, 12, 15, 0, 0, 0, DateTimeKind.Utc);
        category.HasData(Item.Categorias.Select((nome, i) => new ProductCategory
        {
            Id = CategoriaId(i),
            Name = nome,
            CreatedAt = semente,
            UpdatedAt = semente,
        }));

        var brand = b.Entity<Brand>();
        brand.ToTable("brands");
        brand.HasKey(x => x.Id);
        brand.Property(x => x.Name).HasMaxLength(60).IsRequired();
        brand.Property(x => x.NormalizedName).HasMaxLength(60).IsRequired();
        brand.HasIndex(x => x.NormalizedName).IsUnique();

        var store = b.Entity<Store>();
        store.ToTable("stores");
        store.HasKey(x => x.Id);
        store.Property(x => x.Name).HasMaxLength(80).IsRequired();
        store.Property(x => x.NormalizedName).HasMaxLength(80).IsRequired();
        store.HasIndex(x => x.NormalizedName).IsUnique();
        store.HasIndex(x => x.Name).HasMethod("gin").HasOperators("gin_trgm_ops");

        var acquisition = b.Entity<Acquisition>();
        acquisition.ToTable("acquisitions");
        acquisition.HasKey(x => x.Id);
        acquisition.Ignore(x => x.TotalAoa);

        // Relação 1:1 Acquisition ↔ Item.
        acquisition.HasIndex(x => x.ItemId).IsUnique();
        acquisition.HasIndex(x => x.StoreId);
        acquisition.HasOne<Item>().WithOne()
            .HasForeignKey<Acquisition>(x => x.ItemId)
            .IsRequired();
        acquisition.HasOne<Store>().WithMany()
            .HasForeignKey(x => x.StoreId)
            .IsRequired(false);

        acquisition.Property(x => x.PriceAmount).IsRequired();
        acquisition.Property(x => x.PriceCurrency).HasMaxLength(3).IsRequired();
        acquisition.Property(x => x.AcquisitionMethod).HasMaxLength(40);
        acquisition.Property(x => x.Condition).HasMaxLength(40);

        var audit = b.Entity<AdminAuditEntry>();
        audit.ToTable("admin_audit");
        audit.HasKey(x => x.Id);
        audit.Property(x => x.Action).HasMaxLength(40);
        audit.HasIndex(x => x.CreatedAt);
        audit.HasOne<User>().WithMany().HasForeignKey(x => x.AdminId).IsRequired();
    }

    private static void ConfigureNotificacoes(ModelBuilder b)
    {
        var n = b.Entity<Notification>();
        n.ToTable("notifications");
        n.HasKey(x => x.Id);
        n.Property(x => x.Type).HasMaxLength(30);
        n.Property(x => x.Text).HasMaxLength(300);
        n.Property(x => x.Link).HasMaxLength(200);
        n.Property(x => x.Fragment).HasMaxLength(60);
        n.HasIndex(x => new { x.UserId, x.CreatedAt });
        n.HasIndex(x => x.CreatedAt).HasDatabaseName("IX_notifications_por_enviar").HasFilter("\"EmailedAt\" IS NULL");
        n.HasOne<User>().WithMany().HasForeignKey(x => x.UserId).IsRequired();
        n.HasOne<User>().WithMany().HasForeignKey(x => x.ActorId).IsRequired().OnDelete(DeleteBehavior.Cascade);
    }

    /// <summary>Ids fixos das categorias semeadas (pela ordem de <see cref="Item.Categorias"/>).</summary>
    public static Guid CategoriaId(int indice) => new($"00000000-0000-0000-0000-0000000000{indice + 1:D2}");

    public static Guid CategoriaId(string nome)
    {
        var i = Item.Categorias.ToList().IndexOf(nome);
        return i < 0 ? throw new ArgumentException($"Categoria desconhecida: {nome}") : CategoriaId(i);
    }
}
