namespace SetupsAO.Api.Modulos;

// Contratos JSON da API v1. Os nomes seguem os modelos do front-end
// (web/src/app/core/models.ts) para a troca do store mock ser direta.

/// <summary>Utilizador em listas e cartões.</summary>
public sealed record UserMini(Guid Id, string Handle, string Name, int Avatar);

/// <summary>Perfil público.</summary>
public sealed record PerfilDto(
    Guid Id, string Handle, string Name, string Bio, string Location, int Avatar,
    int Seguidores, int ASeguir, int RespostasUteis, int Versoes, bool Sigo, DateTime CreatedAt);

/// <summary>Sessão atual (o próprio utilizador), com email, papel e preferências.</summary>
public sealed record EuDto(
    Guid Id, string Handle, string Name, string Email, string Bio, string Location, int Avatar,
    string Role, PreferenciasEmailDto EmailPrefs, string? Provider);

public sealed record PreferenciasEmailDto(bool Conversa, bool Reacoes, bool Resumo);

public sealed record AquisicaoDto(
    string Origin, Guid? StoreId, string? Store, string? Date, string Condition,
    decimal Amount, string Currency, decimal Rate, decimal PriceAoa, decimal Freight, decimal Taxes);

public sealed record PinDto(Guid PhotoId, double X, double Y);

public sealed record ItemDto(
    Guid Id, int Position, Guid? ProductId, string Name, string Short, string? Brand,
    string Category, AquisicaoDto Acquisition, PinDto? Pin);

/// <summary>Foto: URLs das variantes quando a imagem já foi processada.</summary>
public sealed record FotoDto(Guid Id, Guid ImageId, string Status, string? Src, string? Thumb, int? Width, int? Height);

public sealed record ContagensDto(int Gosto, int Inspirador, int Guardados, int Comentarios);

public sealed record MeuEstadoDto(bool Gosto, bool Inspirador, bool Guardado);

public sealed record ProvaSocialDto(IReadOnlyList<UserMini> Seguidos, IReadOnlyList<UserMini> Outros, int Total);

public sealed record ComentarioMini(Guid Id, UserMini User, string Body, DateTime CreatedAt);

public sealed record VersaoDto(
    Guid Id, Guid SetupId, UserMini User, int N, bool Atual, string Title, string Change,
    string Description, string Nicho, string Location, string[] Tags, DateTime CreatedAt,
    decimal Total, IReadOnlyList<ItemDto> Items, IReadOnlyList<FotoDto> Photos,
    ContagensDto Contagens, MeuEstadoDto? Eu, ProvaSocialDto ProvaSocial, ComentarioMini? Destaque);

/// <summary>Entrada do histórico de versões de um setup.</summary>
public sealed record VersaoResumoDto(Guid Id, int N, string Title, string Change, DateTime CreatedAt, decimal Total, int Pecas);

public sealed record ComentarioDto(
    Guid Id, Guid VersionId, UserMini? User, Guid? ParentId, Guid? ItemId, string? Body,
    DateTime CreatedAt, bool Removido, int Gostos, bool Gostei, Guid? HelpfulReplyId,
    int QueremSaber, bool QueroSaber, IReadOnlyList<ComentarioDto> Respostas);

public sealed record PerguntaDto(ComentarioDto Comment, VersaoRefDto Version, string Tema, int Respostas);

public sealed record VersaoRefDto(Guid Id, int N, string Title, UserMini User);

public sealed record NovidadeDto(UserMini User, VersaoRefDto Version, DateTime CreatedAt, bool Nova);

public sealed record NotificacaoDto(
    Guid Id, UserMini Actor, string Type, string Text, string Link, string? Fragment, DateTime CreatedAt, DateTime? ReadAt);

public sealed record ColecaoDto(Guid Id, string Name, int Total, IReadOnlyList<Guid> VersionIds, DateTime UpdatedAt);

public sealed record ProdutoDto(Guid Id, string Name, string? Brand, string? Category, string Status, Guid? MergedInto, DateTime CreatedAt);

public sealed record LojaDto(Guid Id, string Name, bool Verified);
