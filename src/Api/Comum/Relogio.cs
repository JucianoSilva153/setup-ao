namespace SetupsAO.Api.Comum;

/// <summary>Arredonda ao microssegundo, a precisão do timestamp do PostgreSQL, para os cursores baterem certo.</summary>
public static class Relogio
{
    public static DateTime Agora(this TimeProvider tp)
    {
        var t = tp.GetUtcNow().UtcDateTime;
        return new DateTime(t.Ticks - t.Ticks % 10, DateTimeKind.Utc);
    }
}
