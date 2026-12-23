# CRM Germinare — demonstração

Protótipo de layout do CRM comercial da Germinare, para avaliação das funcionalidades.

**Os dados desta demonstração são fictícios.** Nomes de empresa, CNPJ, contatos e
resumos de conversa foram gerados aleatoriamente. Cidades, datas e situações foram
mantidas apenas para o painel ter volume realista.

## Abas

| Aba | O que mostra |
|---|---|
| Visão geral | Funil (contatadas → prospect → lead → oportunidade → cliente), oportunidades e metas |
| Ação | Atividades do dia, fila de trabalho, metas da agenda, mapa da carteira e calendário |
| Histórico | Lançamento manual com todos os campos obrigatórios e trava de edição da tabela |
| Leads enviados | Arrastar leads para corretagem ou consultoria e registrar o retorno |

## Publicar no GitHub Pages

1. Criar um repositório **público** e enviar todos estes arquivos na raiz.
2. *Settings → Pages → Source: Deploy from a branch → Branch: `main` / `(root)` → Save*.
3. Em 1–2 minutos o endereço `https://<usuario>.github.io/<repositorio>/` fica no ar.

## Estrutura

```
index.html                estrutura das 4 abas
styles.css                tema preto + laranja da marca
app.js                    toda a lógica do painel
data/dados.js             base de demonstração (fictícia)
data/coords.js            coordenadas dos municípios para o mapa
assets/logo.png           logo
vendor/leaflet/           biblioteca do mapa (local, sem CDN)
vendor/xlsx/              leitor de planilha (local, sem CDN)
Germinare_CRM_DEMO.xlsx   planilha fictícia para testar o botão "Carregar planilha"
```

Nenhuma biblioteca vem de CDN: o painel abre mesmo com a rede bloqueada.
Só os quadradinhos do mapa (tiles) vêm da internet; sem rede, os pontos das
empresas continuam aparecendo sobre um fundo vazio.

## Botões do topo

- **Carregar planilha** — lê um arquivo no formato do CRM (abas *Leads prospecção*
  e *Histórico*). Use o `Germinare_CRM_DEMO.xlsx` para testar.
- **Reiniciar demo** — apaga envios, metas e lançamentos criados no navegador e
  volta ao estado inicial.

O estado criado pelo usuário (envios, metas, lançamentos) fica no `localStorage` do
navegador de quem acessa — cada visitante tem o seu, e nada é enviado para servidor
nenhum.
