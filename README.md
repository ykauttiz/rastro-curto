<a href="https://ykauttiz.github.io/rastro-curto/"><img src=".github/overview.svg" width="100%" alt="Rastro Curto · requisições de dois segundos ou mais em duas capturas"></a>

**Compare duas gravações de rede sem anexar o HAR ao chamado.** O navegador transforma as capturas em um boletim de contagens e percentuais para suporte e testes.

[**Comparar capturas ↗**](https://ykauttiz.github.io/rastro-curto/) · [Testes](https://github.com/ykauttiz/rastro-curto/actions) · [Contribuir](CONTRIBUTING.md) · [Portfólio](https://ykauttiz.github.io/contratempo/portfolio/)

## Leia um boletim de exemplo

Escolha **Experimentar com um caso fictício**. Cada gravação contém seis requisições.

| Indicador | Antes | Depois | Variação |
| --- | ---: | ---: | ---: |
| Duração ≥ 2 s | 2 de 6 (33,3%) | 0 de 6 (0,0%) | −33,3 p.p. |
| Respostas 4xx ou 5xx | 1 de 6 (16,7%) | 0 de 6 (0,0%) | −16,7 p.p. |

A resposta 503 também demorou mais de dois segundos. **Não some as linhas** para contar requisições afetadas. A mesma requisição pode aparecer nas duas.

**Inverter A e B** recalcula o relatório e troca o sentido das diferenças. Revise o texto antes de usar **Copiar boletim**. Se a área de transferência estiver bloqueada, o aplicativo seleciona o texto para cópia manual.

## Use suas capturas

1. Na aba Rede das ferramentas de desenvolvimento, grave a tarefa e exporte um HAR. Repita o mesmo fluxo e mantenha aparelho, cache e conexão comparáveis.
2. Abra a primeira gravação em A. Use B se quiser comparar. O limite é 12 MiB e 50 mil entradas por arquivo.
3. Leia Δ como a contagem de B menos a de A. Um resultado negativo na faixa mais lenta indica menos requisições nessa faixa. O tempo de cada entrada pode se sobrepor ao de outra.
4. Para recomeçar, clique em **Limpar a sessão**. Apenas a preferência de tema persiste no navegador.

## Como interpretar a comparação

- **Base de cálculo.** Cada percentual usa o total da própria captura, incluindo entradas sem tempo medido. Uma captura vazia exibe um travessão.
- **Duração.** O [motor](core.js) separa as medições em menos de 100 ms, de 100 a menos de 500 ms, de 500 a menos de 2.000 ms e a partir de 2.000 ms. Valores ausentes, negativos ou não numéricos ficam sem medição.
- **Resposta HTTP.** Códigos inteiros de 100 a 599 entram na família correspondente. Os demais ficam como desconhecidos. Só 4xx e 5xx entram na taxa de erros.
- **Alcance.** O boletim mostra o que mudou entre duas amostras. Para identificar a rota ou a causa, investigue a gravação original em ambiente privado.

## Antes de compartilhar

> [!WARNING]
> Um HAR original pode conter credenciais, cookies e endereços internos. Compartilhe apenas o boletim revisado. Até as contagens podem revelar o volume de atividade.

O arquivo de texto omite nomes de arquivos, URLs, datas, cabeçalhos e corpos. A [interface](app.js) processa os dados localmente e permite baixar o boletim. Consulte a [política de segurança](SECURITY.md).

## Rodar e testar

Na raiz do projeto, inicie o servidor com Python 3 e abra [a página local](http://127.0.0.1:8000/).

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Em outro terminal, execute os testes do motor com Node.js. Para os testes de interface, use um ambiente virtual Python.

```sh
node --test
python -m pip install playwright==1.55.0
python -m playwright install chromium firefox
python smoke.py
```

<details>
<summary><strong>Contexto e referências</strong></summary>

Pesquisa de 22 de novembro de 2026. A Atlassian orienta clientes a gravar a rede durante um problema. O Chrome documenta quais cabeçalhos sensíveis omite por padrão. Cloudflare e BugTape oferecem limpeza de arquivos HAR para continuar investigando as requisições. Aqui, a saída atende a uma pergunta mais restrita e permite comparar duas gravações só pelas contagens. A utilidade desse formato em chamados reais ainda precisa ser avaliada com equipes de suporte.

[Guia de suporte da Atlassian](https://confluence.atlassian.com/kb/generating-har-files-and-analyzing-web-requests-720420612.html) · [Exportação no Chrome](https://developer.chrome.com/docs/devtools/network/reference/#save-as-har) · [Cloudflare HAR Sanitizer](https://har-sanitizer.pages.dev/) · [BugTape](https://bugtape.ai/tools/har-sanitizer/)

</details>
