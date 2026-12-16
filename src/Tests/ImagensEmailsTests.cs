using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Web;
using Microsoft.EntityFrameworkCore;
using NetVips;
using SetupsAO.Api.Modulos.Notificacoes;
using SetupsAO.Api.Modulos.Setups;

namespace SetupsAO.Tests;

public sealed class ImagensEmailsTests(ApiFactory api) : IClassFixture<ApiFactory>
{
    /// <summary>JPEG 300x150 com EXIF a dizer "rodar 90°" e uma marca de câmara.</summary>
    private static byte[] JpegComExif()
    {
        using var preto = Image.Black(300, 150, bands: 3);
        using var img = preto.Mutate(m =>
        {
            m.Set(GValue.GIntType, "orientation", 6);
            m.Set(GValue.GStrType, "exif-ifd0-Make", "CameraSecreta");
        });
        return img.JpegsaveBuffer();
    }

    [Fact]
    public async Task Upload_direto_confirmacao_idempotente_e_processamento_sem_exif()
    {
        var (http, _) = await api.Pessoa("fotografa");
        Assert.Equal(HttpStatusCode.BadRequest, (await http.PostAsJsonAsync("/api/v1/imagens", new { contentType = "image/gif", tamanho = 10 })).StatusCode);

        var pedido = await (await http.PostAsJsonAsync("/api/v1/imagens", new { contentType = "image/jpeg", tamanho = 50_000 }))
            .Content.ReadFromJsonAsync<JsonElement>();
        var id = pedido.G("imageId");
        Assert.Contains("assinado", pedido.GetProperty("uploadUrl").GetString());

        // Ainda não chegou ao bucket.
        Assert.Equal(HttpStatusCode.Conflict, (await http.PostAsync($"/api/v1/imagens/{id}/confirmar", null)).StatusCode);

        var chave = Imagens.ChaveOriginal(id);
        api.Bucket.Objetos[chave] = (JpegComExif(), "image/jpeg");
        var pronta = await (await http.PostAsync($"/api/v1/imagens/{id}/confirmar", null)).Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("pronta", pronta.GetProperty("status").GetString());
        Assert.Equal(150, pronta.GetProperty("width").GetInt32());   // rodada pela orientação
        Assert.Equal(300, pronta.GetProperty("height").GetInt32());
        Assert.StartsWith("https://cdn.teste/img/", pronta.GetProperty("src").GetString());

        // Repetir a confirmação (retry de rede) não reprocessa nem falha.
        Assert.Equal(HttpStatusCode.OK, (await http.PostAsync($"/api/v1/imagens/{id}/confirmar", null)).StatusCode);

        // O original (com EXIF) foi apagado; as variantes não têm metadados.
        Assert.False(api.Bucket.Objetos.ContainsKey(chave));
        foreach (var largura in Imagens.Larguras)
        {
            var (dados, tipo) = api.Bucket.Objetos[Imagens.ChaveVariante(id, largura)];
            Assert.Equal("image/webp", tipo);
            using var v = Image.NewFromBuffer(dados);
            Assert.DoesNotContain("exif-data", v.GetFields());
            Assert.DoesNotContain("exif-ifd0-Make", v.GetFields());
        }

        // Outra pessoa não vê nem confirma esta imagem.
        var (outra, _) = await api.Pessoa("curiosa");
        Assert.Equal(HttpStatusCode.NotFound, (await outra.GetAsync($"/api/v1/imagens/{id}")).StatusCode);

        var versao = await http.Publicar("Com foto real", [Ajuda.Peca("Monitor")], fotos: [id]);
        Assert.Equal("pronta", versao.GetProperty("photos")[0].GetProperty("status").GetString());
    }

    [Fact]
    public async Task Ficheiro_que_nao_e_imagem_fica_falhado()
    {
        var (http, _) = await api.Pessoa("lixo");
        var pedido = await (await http.PostAsJsonAsync("/api/v1/imagens", new { contentType = "image/png", tamanho = 10 }))
            .Content.ReadFromJsonAsync<JsonElement>();
        var id = pedido.G("imageId");
        api.Bucket.Objetos[Imagens.ChaveOriginal(id)] = ("não sou imagem"u8.ToArray(), "image/png");
        var r = await (await http.PostAsync($"/api/v1/imagens/{id}/confirmar", null)).Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("falhou", r.GetProperty("status").GetString());
    }

    [Fact]
    public async Task Uploads_abandonados_sao_limpos_ao_fim_de_24h()
    {
        var (http, _) = await api.Pessoa("desiste");
        var id = (await (await http.PostAsJsonAsync("/api/v1/imagens", new { contentType = "image/jpeg", tamanho = 10 }))
            .Content.ReadFromJsonAsync<JsonElement>()).G("imageId");
        api.Bucket.Objetos[Imagens.ChaveOriginal(id)] = ([1, 2, 3], "image/jpeg");
        await api.Db(db => db.Images.Where(i => i.Id == id).ExecuteUpdateAsync(s => s.SetProperty(i => i.CreatedAt, DateTime.UtcNow.AddHours(-25))));

        await api.Correr<Manutencao>(m => m.LimparUploadsAbandonados(CancellationToken.None));
        Assert.False(await api.Db(db => db.Images.AnyAsync(i => i.Id == id)));
        Assert.False(api.Bucket.Objetos.ContainsKey(Imagens.ChaveOriginal(id)));
    }

    [Fact]
    public async Task Emails_agrupados_respeitam_preferencias_e_resumo_diario()
    {
        var (dono, _) = await api.Pessoa("dona");
        var (fan1, _) = await api.Pessoa("fan1");
        var (fan2, _) = await api.Pessoa("fan2");
        var v = await dono.Publicar("Setup", [Ajuda.Peca("Monitor")]);
        var vid = v.G("id");
        await fan1.PostAsJsonAsync($"/api/v1/versoes/{vid}/comentarios", new { body = "Onde compraste?" });
        await fan2.PostAsJsonAsync($"/api/v1/versoes/{vid}/comentarios", new { body = "Que monitor é?" });
        await fan1.PutAsync($"/api/v1/versoes/{vid}/reacoes/gosto", null); // reações: email desligado por omissão
        await fan1.PutAsync("/api/v1/utilizadores/dona/seguir", null);      // seguidor: vai no resumo

        await api.Correr<EnvioDeEmails>(e => e.EnviarImediatos(CancellationToken.None));
        var dela = api.Emails.Para("dona@exemplo.ao");
        var unico = Assert.Single(dela);
        Assert.Contains("2 novidades", unico.Assunto);
        Assert.Contains("/dona/v1#c-", unico.Texto);
        Assert.DoesNotContain("gostou", unico.Texto);

        // Não repete.
        await api.Correr<EnvioDeEmails>(e => e.EnviarImediatos(CancellationToken.None));
        Assert.Single(api.Emails.Para("dona@exemplo.ao"));

        await api.Correr<EnvioDeEmails>(e => e.EnviarResumoDiario(CancellationToken.None));
        var resumo = api.Emails.Para("dona@exemplo.ao").Last();
        Assert.Contains("resumo do dia", resumo.Assunto);
        Assert.Contains("começou a seguir-te", resumo.Texto);

        // Com o resumo desligado, nada sai.
        await fan1.PutAsJsonAsync("/api/v1/me/preferencias-email", new { conversa = true, reacoes = false, resumo = false });
        await fan1.PostAsync("/api/v1/utilizadores/dona/visto", null);
        await dono.PutAsync("/api/v1/utilizadores/fan1/seguir", null);
        await api.Correr<EnvioDeEmails>(e => e.EnviarResumoDiario(CancellationToken.None));
        Assert.Empty(api.Emails.Para("fan1@exemplo.ao"));
    }

    [Fact]
    public async Task Recuperar_e_redefinir_palavra_passe()
    {
        await api.Pessoa("esquecida");
        var anon = api.Anonimo();
        Assert.Equal(HttpStatusCode.Accepted, (await anon.PostAsJsonAsync("/api/v1/auth/recuperar", new { email = "ninguem@exemplo.ao" })).StatusCode);
        Assert.Equal(HttpStatusCode.Accepted, (await anon.PostAsJsonAsync("/api/v1/auth/recuperar", new { email = "esquecida@exemplo.ao" })).StatusCode);

        var email = Assert.Single(api.Emails.Para("esquecida@exemplo.ao"));
        var url = email.Texto.Split(' ', '\n').First(p => p.Contains("/recuperar?"));
        var token = HttpUtility.ParseQueryString(new Uri(url).Query)["token"];

        Assert.Equal(HttpStatusCode.BadRequest, (await anon.PostAsJsonAsync("/api/v1/auth/redefinir", new { email = "esquecida@exemplo.ao", token = "errado", password = "novaSenha9" })).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await anon.PostAsJsonAsync("/api/v1/auth/redefinir", new { email = "esquecida@exemplo.ao", token, password = "novaSenha9" })).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await anon.PostAsJsonAsync("/api/v1/auth/login", new { email = "esquecida@exemplo.ao", password = "novaSenha9" })).StatusCode);
    }
}
