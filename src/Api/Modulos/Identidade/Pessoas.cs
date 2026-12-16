using Microsoft.EntityFrameworkCore;
using SetupsAO.Infrastructure;

namespace SetupsAO.Api.Modulos;

public static class Pessoas
{
    public static async Task<Dictionary<Guid, UserMini>> Mini(SetupsAoDbContext db, IEnumerable<Guid> ids, CancellationToken ct)
    {
        var lista = ids.Distinct().ToList();
        if (lista.Count == 0) return [];
        return await db.Users.AsNoTracking().Where(u => lista.Contains(u.Id))
            .Select(u => new UserMini(u.Id, u.Handle, u.DisplayName, u.Avatar))
            .ToDictionaryAsync(u => u.Id, ct);
    }
}
