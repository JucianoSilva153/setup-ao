using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using SetupsAO.Domain.Catalogo;
using SetupsAO.Domain.Identidade;
using SetupsAO.Domain.Setups;

namespace SetupsAO.Tests;

public sealed class FluxosTests(ApiFactory api) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task Registo_sessao_e_handle_unico()
    {
        var (http, id) = await api.Pessoa("ana.k");
        var eu = await http.Json("/api/v1/auth/me");
        Assert.Equal(id, eu.G("id"));
        Assert.Equal("ana.k", eu.GetProperty("handle").GetString());

        var outro = api.Anonimo();
        var r = await outro.PostAsJsonAsync("/api/v1/auth/register",
            new { email = "outra@exemplo.ao", password = "segredo123", displayName = "Outra", handle = "Ana.K" });
        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);

        Assert.Equal(HttpStatusCode.Unauthorized, (await api.Anonimo().GetAsync("/api/v1/auth/me")).StatusCode);
        var livre = await outro.Json("/api/v1/auth/handle/publicar");
        Assert.False(livre.GetProperty("livre").GetBoolean());
    }

    [Fact]
    public async Task Publicar_versoes_feed_mostra_so_a_atual_e_historico_completo()
    {
        var (http, _) = await api.Pessoa("nelson");
        var v1 = await http.Publicar("Primeiro", [Ajuda.Peca("LG 27GL850", valor: 300_000), Ajuda.Peca("Cadeira X", "Mobiliário", 50, "USD", 900, "Importei", null)]);
        Assert.Equal(1, v1.GetProperty("n").GetInt32());
        Assert.Equal(300_000m + 45_000m, v1.GetProperty("total").GetDecimal());
        Assert.Equal("Primeira versão", v1.GetProperty("change").GetString());

        // O produto novo nasce pendente e a loja é registada.
        var produto = await api.Db(db => db.Products.SingleAsync(p => p.Name == "LG 27GL850"));
        Assert.Equal(ProductStatus.Pendente, produto.Status);
        Assert.True(await api.Db(db => db.Stores.AnyAsync(s => s.NormalizedName == "loja kero")));

        var v2 = await http.Publicar("Segundo", [Ajuda.Peca("Monitor", produtoId: produto.Id)], mudanca: "Troquei a cadeira");
        Assert.Equal(2, v2.GetProperty("n").GetInt32());

        var feed = await api.Anonimo().Json("/api/v1/feed?q=nelson");
        var ids = feed.GetProperty("itens").EnumerateArray().Select(v => v.G("id")).ToList();
        Assert.Contains(v2.G("id"), ids);
        Assert.DoesNotContain(v1.G("id"), ids);

        var setup = await api.Anonimo().Json("/api/v1/setups/nelson");
        Assert.Equal(2, setup.GetProperty("versoes").GetArrayLength());
        Assert.Equal(v2.G("id"), setup.GetProperty("atual").G("id"));

        // Versões anteriores continuam públicas e navegáveis.
        var antiga = await api.Anonimo().Json("/api/v1/setups/nelson/versoes/1");
        Assert.False(antiga.GetProperty("atual").GetBoolean());
        Assert.Equal(2, antiga.GetProperty("items").GetArrayLength());
        var importada = antiga.GetProperty("items")[1].GetProperty("acquisition");
        Assert.Equal("USD", importada.GetProperty("currency").GetString());
        Assert.Equal(50m, importada.GetProperty("amount").GetDecimal());
        Assert.Equal(45_000m, importada.GetProperty("priceAoa").GetDecimal());
    }

    [Fact]
    public async Task Idempotency_key_nao_duplica_a_publicacao()
    {
        var (http, _) = await api.Pessoa("idem");
        var a = await http.Publicar("Uma", [Ajuda.Peca("Teclado", "Periféricos")], chave: "k-1");
        var b = await http.Publicar("Uma", [Ajuda.Peca("Teclado", "Periféricos")], chave: "k-1");
        Assert.Equal(a.G("id"), b.G("id"));
        var setup = await http.Json("/api/v1/setups/idem");
        Assert.Equal(1, setup.GetProperty("versoes").GetArrayLength());
    }

    [Fact]
    public async Task Publicar_valida_dados()
    {
        var (http, _) = await api.Pessoa("valida");
        var r = await http.PostAsJsonAsync("/api/v1/setup/versoes", new
        {
            title = "", nicho = "Culinária",
            items = new[] { Ajuda.Peca("X", "Inventada", moeda: "BTC") },
        });
        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        var erros = (await r.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errors");
        Assert.True(erros.TryGetProperty("title", out _));
        Assert.True(erros.TryGetProperty("nicho", out _));
        Assert.True(erros.TryGetProperty("items[0].category", out _));
        Assert.True(erros.TryGetProperty("items[0].acquisition.currency", out _));

        Assert.Equal(HttpStatusCode.Unauthorized, (await api.Anonimo().PostAsJsonAsync("/api/v1/setup/versoes", new { })).StatusCode);
    }

    [Fact]
    public async Task Seguir_novidades_por_ver_e_notificacao_de_nova_versao()
    {
        var (mira, _) = await api.Pessoa("mira");
        var (joao, _) = await api.Pessoa("joao");
        await mira.Publicar("Mesa", [Ajuda.Peca("Mesa", "Mobiliário")]);

        Assert.Equal(HttpStatusCode.NoContent, (await joao.PutAsync("/api/v1/utilizadores/mira/seguir", null)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await joao.PutAsync("/api/v1/utilizadores/joao/seguir", null)).StatusCode);
        var perfil = await joao.Json("/api/v1/utilizadores/mira");
        Assert.Equal(1, perfil.GetProperty("seguidores").GetInt32());
        Assert.True(perfil.GetProperty("sigo").GetBoolean());

        var nov = await joao.Json("/api/v1/me/novidades");
        Assert.False(nov[0].GetProperty("nova").GetBoolean());

        await mira.Publicar("Mesa nova", [Ajuda.Peca("Mesa", "Mobiliário")]);
        nov = await joao.Json("/api/v1/me/novidades");
        Assert.True(nov[0].GetProperty("nova").GetBoolean());
        Assert.Equal(2, nov[0].GetProperty("version").GetProperty("n").GetInt32());

        var notif = await joao.Json("/api/v1/me/notificacoes");
        Assert.Contains(notif.GetProperty("itens").EnumerateArray(), n => n.GetProperty("type").GetString() == "versao");

        await joao.PostAsync("/api/v1/utilizadores/mira/visto", null);
        nov = await joao.Json("/api/v1/me/novidades");
        Assert.False(nov[0].GetProperty("nova").GetBoolean());

        // Mira foi notificada de que o João a segue.
        var dela = await mira.Json("/api/v1/me/notificacoes");
        Assert.Contains(dela.GetProperty("itens").EnumerateArray(), n => n.GetProperty("type").GetString() == "seguidor");
        Assert.Equal(HttpStatusCode.NoContent, (await mira.PostAsync("/api/v1/me/notificacoes/lidas", null)).StatusCode);
        Assert.Equal(0, (await mira.Json("/api/v1/me/notificacoes/por-ler")).GetProperty("porLer").GetInt32());
    }

    [Fact]
    public async Task Conversa_pergunta_sobre_peca_resposta_util_e_quero_saber()
    {
        var (dono, _) = await api.Pessoa("edson");
        var (perg, _) = await api.Pessoa("weza");
        var (resp, _) = await api.Pessoa("beto");
        var (curioso, _) = await api.Pessoa("kilu");
        var v = await dono.Publicar("Gaming", [Ajuda.Peca("UPS 1500VA", "Energia")], "Gaming");
        var vid = v.G("id");
        var ups = v.GetProperty("items")[0].G("id");

        var rp = await perg.PostAsJsonAsync($"/api/v1/versoes/{vid}/comentarios", new { body = "Aguenta quanto tempo?", itemId = ups });
        Assert.True(rp.IsSuccessStatusCode, await rp.Content.ReadAsStringAsync());
        var pergunta = await rp.Content.ReadFromJsonAsync<JsonElement>();
        var pid = pergunta.G("id");
        Assert.Equal(ups, pergunta.G("itemId"));

        var resposta = await (await resp.PostAsJsonAsync($"/api/v1/versoes/{vid}/comentarios", new { body = "Uns 20 min.", parentId = pid }))
            .Content.ReadFromJsonAsync<JsonElement>();
        var rid = resposta.G("id");

        // Não há respostas a respostas (thread de um nível).
        Assert.Equal(HttpStatusCode.BadRequest, (await perg.PostAsJsonAsync($"/api/v1/versoes/{vid}/comentarios", new { body = "x", parentId = rid })).StatusCode);

        Assert.Equal(HttpStatusCode.NoContent, (await curioso.PutAsync($"/api/v1/comentarios/{pid}/quero-saber", null)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await curioso.PutAsync($"/api/v1/comentarios/{pid}/quero-saber", null)).StatusCode);

        var abertas = await api.Anonimo().Json("/api/v1/perguntas?abertas=true");
        var minha = abertas.GetProperty("itens").EnumerateArray().Single(p => p.GetProperty("comment").G("id") == pid);
        Assert.Equal("Energia", minha.GetProperty("tema").GetString());

        // Só quem perguntou marca a resposta útil.
        Assert.Equal(HttpStatusCode.Forbidden, (await dono.PutAsJsonAsync($"/api/v1/comentarios/{pid}/resposta-util", new { replyId = rid })).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await perg.PutAsJsonAsync($"/api/v1/comentarios/{pid}/resposta-util", new { replyId = rid })).StatusCode);

        abertas = await api.Anonimo().Json("/api/v1/perguntas?abertas=true");
        Assert.DoesNotContain(abertas.GetProperty("itens").EnumerateArray(), p => p.GetProperty("comment").G("id") == pid);

        var perfil = await api.Anonimo().Json("/api/v1/utilizadores/beto");
        Assert.Equal(1, perfil.GetProperty("respostasUteis").GetInt32());

        var notCurioso = await curioso.Json("/api/v1/me/notificacoes");
        Assert.Contains(notCurioso.GetProperty("itens").EnumerateArray(), n => n.GetProperty("type").GetString() == "pergunta-respondida");
        var notResp = await resp.Json("/api/v1/me/notificacoes");
        Assert.Contains(notResp.GetProperty("itens").EnumerateArray(), n => n.GetProperty("type").GetString() == "util");

        // Gostos em comentários: idempotentes e contados.
        await curioso.PutAsync($"/api/v1/comentarios/{rid}/gosto", null);
        await curioso.PutAsync($"/api/v1/comentarios/{rid}/gosto", null);
        var conversa = await curioso.Json($"/api/v1/versoes/{vid}/comentarios");
        var r0 = conversa[0].GetProperty("respostas")[0];
        Assert.Equal(1, r0.GetProperty("gostos").GetInt32());
        Assert.True(r0.GetProperty("gostei").GetBoolean());
        Assert.Equal(rid, conversa[0].G("helpfulReplyId"));
        Assert.Equal(1, conversa[0].GetProperty("queremSaber").GetInt32());

        // Resposta útil apagada: fica "removida" e pode marcar-se outra.
        await resp.DeleteAsync($"/api/v1/comentarios/{rid}");
        conversa = await api.Anonimo().Json($"/api/v1/versoes/{vid}/comentarios");
        Assert.True(conversa[0].GetProperty("respostas")[0].GetProperty("removido").GetBoolean());
        Assert.Equal(JsonValueKind.Null, conversa[0].GetProperty("respostas")[0].GetProperty("body").ValueKind);
    }

    [Fact]
    public async Task Comentario_sobre_peca_de_outra_versao_e_rejeitado()
    {
        var (a, _) = await api.Pessoa("pecaa");
        var v1 = await a.Publicar("v1", [Ajuda.Peca("Rato", "Periféricos")]);
        var v2 = await a.Publicar("v2", [Ajuda.Peca("Rato", "Periféricos")]);
        var r = await a.PostAsJsonAsync($"/api/v1/versoes/{v2.G("id")}/comentarios",
            new { body = "?", itemId = v1.GetProperty("items")[0].G("id") });
        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
    }

    [Fact]
    public async Task Reacoes_guardados_e_colecoes_por_versao()
    {
        var (dono, _) = await api.Pessoa("tchi");
        var (fa, _) = await api.Pessoa("fan");
        var v = await dono.Publicar("Podcast", [Ajuda.Peca("Microfone", "Áudio")], "Áudio e conteúdo");
        var vid = v.G("id");

        Assert.Equal(HttpStatusCode.NoContent, (await fa.PutAsync($"/api/v1/versoes/{vid}/reacoes/inspirador", null)).StatusCode);
        await fa.PutAsync($"/api/v1/versoes/{vid}/reacoes/inspirador", null);
        await fa.PutAsync($"/api/v1/versoes/{vid}/reacoes/gosto", null);
        Assert.Equal(HttpStatusCode.BadRequest, (await fa.PutAsync($"/api/v1/versoes/{vid}/reacoes/odio", null)).StatusCode);

        var col = await (await fa.PostAsJsonAsync("/api/v1/me/colecoes", new { name = "Estúdio", versionId = vid })).Content.ReadFromJsonAsync<JsonElement>();
        var visto = await fa.Json($"/api/v1/versoes/{vid}");
        Assert.Equal(1, visto.GetProperty("contagens").GetProperty("inspirador").GetInt32());
        Assert.Equal(1, visto.GetProperty("contagens").GetProperty("gosto").GetInt32());
        Assert.Equal(1, visto.GetProperty("contagens").GetProperty("guardados").GetInt32());
        Assert.True(visto.GetProperty("eu").GetProperty("guardado").GetBoolean());

        // Tirar dos guardados tira também da coleção.
        await fa.DeleteAsync($"/api/v1/versoes/{vid}/guardado");
        var cols = await fa.Json("/api/v1/me/colecoes");
        Assert.Equal(0, cols[0].GetProperty("total").GetInt32());

        // Coleções são privadas.
        Assert.Equal(HttpStatusCode.NotFound, (await dono.GetAsync($"/api/v1/colecoes/{col.G("id")}")).StatusCode);

        var notif = await dono.Json("/api/v1/me/notificacoes");
        Assert.Equal(2, notif.GetProperty("itens").EnumerateArray().Count(n => n.GetProperty("type").GetString() == "reacao"));
    }

    [Fact]
    public async Task Admin_funde_produtos_sem_mexer_em_precos()
    {
        var (admin, adminId) = await api.Pessoa("equipa");
        await api.Db(async db =>
        {
            var role = await db.Roles.SingleOrDefaultAsync(r => r.Name == Roles.Admin);
            if (role is null)
            {
                role = new IdentityRole<Guid>(Roles.Admin) { Id = Guid.CreateVersion7(), NormalizedName = "ADMIN" };
                db.Roles.Add(role);
            }
            var roleId = role.Id;
            db.UserRoles.Add(new IdentityUserRole<Guid> { UserId = adminId, RoleId = roleId });
            return await db.SaveChangesAsync();
        });
        // O papel entra no cookie no login seguinte.
        await admin.PostAsync("/api/v1/auth/logout", null);
        (await admin.PostAsJsonAsync("/api/v1/auth/login", new { email = "equipa@exemplo.ao", password = "segredo123" })).EnsureSuccessStatusCode();

        var (u, _) = await api.Pessoa("dup");
        await u.Publicar("Dups", [Ajuda.Peca("Ryzen 5 5600", "Computador", 200_000), Ajuda.Peca("ryzen 5 5600x", "Computador", 210_000)]);
        var a = await api.Db(db => db.Products.SingleAsync(p => p.Name == "Ryzen 5 5600"));
        var b = await api.Db(db => db.Products.SingleAsync(p => p.Name == "ryzen 5 5600x"));

        Assert.Equal(HttpStatusCode.Forbidden, (await u.PostAsJsonAsync($"/api/v1/admin/produtos/{b.Id}/fundir", new { destinoId = a.Id })).StatusCode);
        var r = await admin.PostAsJsonAsync($"/api/v1/admin/produtos/{b.Id}/fundir", new { destinoId = a.Id });
        Assert.Equal(HttpStatusCode.OK, r.StatusCode);

        Assert.Equal(2, await api.Db(db => db.Items.CountAsync(i => i.ProductId == a.Id)));
        Assert.Equal(ProductStatus.Fundido, (await api.Db(db => db.Products.SingleAsync(p => p.Id == b.Id))).Status);
        Assert.Equal(2, await api.Db(db => db.Acquisitions.CountAsync(x => x.PriceAoa == 200_000 || x.PriceAoa == 210_000)));

        var sug = await api.Anonimo().Json("/api/v1/produtos/sugestoes?q=ryzen");
        Assert.Single(sug.EnumerateArray());

        var resumo = await api.Anonimo().Json($"/api/v1/produtos/{a.Id}");
        Assert.Equal(200_000m, resumo.GetProperty("min").GetDecimal());
        Assert.Equal(210_000m, resumo.GetProperty("max").GetDecimal());

        var registo = await admin.Json("/api/v1/admin/registo");
        Assert.Contains("Fundiu", registo.GetProperty("itens")[0].GetProperty("text").GetString());
    }

    [Fact]
    public async Task Feed_filtra_ordena_e_pagina_por_cursor()
    {
        // 14 pessoas com o mesmo marcador no título, para isolar este teste.
        var pessoas = new List<HttpClient>();
        for (var i = 0; i < 14; i++)
        {
            var (h, _) = await api.Pessoa($"feed{i:D2}");
            await h.Publicar($"zfeed {i}", [Ajuda.Peca("Monitor", valor: 100_000 * (i + 1), origem: i % 2 == 0 ? "Segunda mão" : "Loja em Luanda")],
                i < 5 ? "Gaming" : "Design", i == 3 ? "Lobito, Benguela" : "Talatona, Luanda");
            pessoas.Add(h);
        }
        var anon = api.Anonimo();
        var p1 = await anon.Json("/api/v1/feed?q=zfeed");
        Assert.Equal(12, p1.GetProperty("itens").GetArrayLength());
        Assert.Equal("zfeed 13", p1.GetProperty("itens")[0].GetProperty("title").GetString());
        Assert.Equal(5, p1.GetProperty("porNicho").GetProperty("Gaming").GetInt32());
        var p2 = await anon.Json($"/api/v1/feed?q=zfeed&cursor={p1.GetProperty("seguinte").GetString()}");
        Assert.Equal(2, p2.GetProperty("itens").GetArrayLength());
        Assert.Equal(JsonValueKind.Null, p2.GetProperty("seguinte").ValueKind);

        Assert.Equal(5, (await anon.Json("/api/v1/feed?q=zfeed&nicho=Gaming")).GetProperty("itens").GetArrayLength());
        Assert.Equal(3, (await anon.Json("/api/v1/feed?q=zfeed&min=200000&max=400000")).GetProperty("itens").GetArrayLength());
        Assert.Equal(7, (await anon.Json("/api/v1/feed?q=zfeed&origem=Segunda%20m%C3%A3o")).GetProperty("itens").GetArrayLength());
        Assert.Single((await anon.Json("/api/v1/feed?q=zfeed&cidade=Benguela")).GetProperty("itens").EnumerateArray());
        Assert.Equal(0, (await anon.Json("/api/v1/feed?q=zfeed&peca=Energia")).GetProperty("itens").GetArrayLength());

        // Mais reagidos: a versão com reações sobe.
        var alvo = (await anon.Json("/api/v1/setups/feed02")).GetProperty("atual").G("id");
        await pessoas[5].PutAsync($"/api/v1/versoes/{alvo}/reacoes/gosto", null);
        await pessoas[6].PutAsync($"/api/v1/versoes/{alvo}/reacoes/gosto", null);
        var reagidos = await anon.Json("/api/v1/feed?q=zfeed&ordem=reagidos");
        Assert.Equal(alvo, reagidos.GetProperty("itens")[0].G("id"));

        // Prova social: quem eu sigo aparece primeiro.
        await pessoas[0].PutAsync("/api/v1/utilizadores/feed06/seguir", null);
        var visto = await pessoas[0].Json($"/api/v1/versoes/{alvo}");
        Assert.Equal("feed06", visto.GetProperty("provaSocial").GetProperty("seguidos")[0].GetProperty("handle").GetString());
    }

    [Fact]
    public async Task Fotos_tem_de_ser_da_pessoa_e_estar_carregadas()
    {
        var (a, aId) = await api.Pessoa("fotos");
        var (_, bId) = await api.Pessoa("fotosb");
        Guid Img(Guid dono, ImageStatus st, SetupsAO.Infrastructure.SetupsAoDbContext db)
        {
            var i = new Image { Id = Guid.CreateVersion7(), UserId = dono, StorageKey = $"originais/{Guid.NewGuid():N}", ContentType = "image/jpeg", Status = st, CreatedAt = DateTime.UtcNow };
            db.Images.Add(i);
            return i.Id;
        }
        var (minha, alheia, pendente) = await api.Db(async db =>
        {
            var r = (Img(aId, ImageStatus.Pronta, db), Img(bId, ImageStatus.Pronta, db), Img(aId, ImageStatus.Pendente, db));
            await db.SaveChangesAsync();
            return r;
        });

        var v = await a.Publicar("Com foto", [Ajuda.Peca("Monitor", pin: new { photo = 0, x = 40.5, y = 60 })], fotos: [minha]);
        Assert.Equal(minha, v.GetProperty("photos")[0].G("imageId"));
        Assert.Equal(v.GetProperty("photos")[0].G("id"), v.GetProperty("items")[0].GetProperty("pin").G("photoId"));

        foreach (var f in new[] { alheia, pendente })
        {
            var r = await a.PostAsJsonAsync("/api/v1/setup/versoes", new { title = "x", nicho = "Design", photos = new[] { f }, items = Array.Empty<object>() });
            Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        }
    }
}
