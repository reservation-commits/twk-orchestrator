# Toulouse: lista de casas para o arsenal (2026-11-25)

Captação com `captar_paris.js --cidade Toulouse`, mesmo funil de Paris. Nada foi escrito no banco. Dados completos de cada casa aprovada (endereço, coordenadas, horários, `place_id`, endereços das fotos): `Agente Gerenciador do Banco de Dados/twk-db-agent/audit-output/captacao-toulouse-2026-11-25.json`.

**Critério (o de Paris):** aberta, nota 4,5 ou mais, 100 avaliações ou mais, preço verificado, site próprio, telefone internacional, horários reais, e-mail de reserva no domínio da casa, capa em alta resolução. Diferença: aceitei preço `$$` para a lista não nascer vazia; a barra de Paris é `$$$`.

**Custo real:** US$ 4,71 (48 buscas, 124 detalhes, 26 leituras de foto). Preço do Places pela tabela do Google, a conferir na fatura.

**Lacuna:** o banco não respondeu deste notebook. A conferência contra o catálogo foi por nome, com o arquivo de auditoria de 24/09 (20 casas de Toulouse). Antes de qualquer INSERT, rodar o dedupe pelo banco.

## Funil (fato)

198 casas distintas → 124 passaram na busca → 26 com todos os dados e e-mail próprio → **8 com fotos aprovadas**.

Onde a cidade perde: 61 casas sem e-mail próprio no site (32 sem e-mail, 29 só Gmail ou parecido), 18 sem foto em alta resolução, 14 sem site próprio.

## A. Completas hoje: dados e fotos verificados (8)

| Casa | Preço | Nota · avaliações | Telefone | E-mail | Fotos | Observação |
|---|---|---|---|---|---|---|
| Michel Sarran | $$$$ | 4,8 · 1.653 | +33 5 61 12 32 32 | contact@michel-sarran.com | capa 2000×1300 + 3 | já no catálogo e já com capa + 3 no ar (ver correção de 26/11) |
| La Verrière | $$$ | 4,6 · 912 | +33 5 61 47 28 35 | contact@laverriere-toulouse.fr | capa 2048×2048 + 4 | nova; capa quadrada, de prato |
| Gueuleton Toulouse | $$$ | 4,6 · 1.804 | +33 9 74 64 07 36 | contact@gueuleton.fr | capa 2400×1350, sem galeria | nova; é rede, e-mail da rede |
| Prima Lova | $$ | 4,8 · 8.520 | +33 5 67 68 77 19 | recrutement@primafamily.fr | capa 1921×900 + 2 | **e-mail é de recrutamento, não de reserva**: trocar antes de usar. Mesmo grupo da Prima Fabbrica, que já temos |
| Chez Mika | $$ | 4,7 · 281 | +33 5 62 85 72 06 | contact@restaurantchezmika.fr | capa 1717×916 + 1 | nova |
| Les Halles d'Adrien | $$ | 4,5 · 263 | +33 5 34 56 59 46 | contact@leshallesdadrien.fr | capa 1920×1200 + 3 | nova |
| L'Assemblée Gourmande | $$ | 4,8 · 235 | +33 5 61 72 69 19 | contact@restaurant-ag-toulouse.fr | capa 1920×930, sem galeria | nova; também é traiteur |
| The Hippi'curian | $$ | 4,7 · 569 | +33 5 61 31 88 43 | contact@lhippicurien.com | capa 1500×430, sem galeria | nova; capa fraca (faixa estreita) |

Na barra de Paris (`$$$` ou mais) passam 3: Michel Sarran, La Verrière e Gueuleton.

**Régua de fotos para Toulouse (decisão do fundador, 25/11):** capa + 2 fotos ou mais. Passam 4: La Verrière (capa + 4), Les Halles d'Adrien (capa + 3), Michel Sarran (capa + 3, já no catálogo) e Prima Lova (capa + 2). Para a Prima Lova, o site também expõe `directionlova@primafamily.fr`, e-mail da direção da casa; é melhor que o de recrutamento, mas não conferi que recebe pedidos de reserva.

**Textos das três casas novas (25/11):** escritos no padrão de 4 blocos (modelo Bonnie e Granite), em inglês, só com fatos lidos no site oficial de cada casa. Arquivo: `Agente Gerenciador do Banco de Dados/twk-db-agent/audit-output/textos-toulouse-2026-11-25.json` (`about_text` e `about_html`). La Verrière 1.302 caracteres, Les Halles d'Adrien 1.250, Prima Lova 1.268. Michel Sarran também recebeu texto novo (1.663), porque o da ficha atual é um parágrafo genérico fora do padrão. **Regra do fundador (25/11):** os textos não citam preços, nomes de chef nem o que troca com frequência (pratos da carta, horários, prêmios datados); a conferência barra `€`, "chef", anos e dias da semana. Conferidos: 4 blocos, 900 ou mais, sem ponto e vírgula, sem `<h6>`, juiz editorial sem reprovação. O `about_html` segue o modelo descrito no lote de Paris; conferir contra o da Bonnie no banco antes de gravar.

## B. Premium a uma peça de distância

**Falta só a foto** (todos os dados e e-mail próprio conferidos; o site não tem imagem em alta resolução):

| Casa | Preço | Nota · avaliações | Observação |
|---|---|---|---|
| Hortùs | $$$$ | 4,9 · 937 | contact@hortus-toulouse.fr (planilha de junho) |
| The Cannery | $$$$ | 4,9 · 427 | |
| Gaïa | $$$ | 4,5 · 4.685 | contact@gaia-toulouse.com (junho) |
| Aux Pieds Sous la Table | $$$ | 4,7 · 3.461 | |
| Vivants | $$$ | 4,7 · 637 | |
| Faire sens | $$$ | 4,7 · 126 | imagens existem, nenhuma de ambiente ou prato |
| Mantesino | $$ | 4,8 · 982 | reservations@mantesino.fr (junho) |
| L'Atrium (Plaza Hôtel, Capitole) | $$ | 4,6 · 1.169 | toulouse@restaurantatrium.fr (junho) |

**Falta só o e-mail de reserva próprio** (fotos ainda não testadas, o funil para antes):

| Casa | Preço | Nota · avaliações | Motivo |
|---|---|---|---|
| Au Pois Gourmand | $$$$ | 4,9 · 8.096 | só e-mail pessoal · já no catálogo |
| Py-r | $$$$ | 4,6 · 976 | só e-mail pessoal · já no catálogo |
| Le Cénacle | $$$$ | 4,6 · 737 | site sem e-mail · já no catálogo, despublicada |
| SEPT | $$$$ | 4,6 · 523 | hoje só e-mail pessoal; a planilha de junho tinha contact@restaurant-sept.fr: **conflito a conferir** |
| Une Table à Deux | $$$ | 4,8 · 1.212 | site sem e-mail |
| L'Émulsion | $$$ | 4,7 · 887 | site sem e-mail |
| Les Volets Rouges | $$$ | 4,9 · 794 | só e-mail pessoal |
| In The Dark | $$$ | 4,7 · 750 | site sem e-mail |
| AGAPES | $$$ | 5,0 · 492 | só e-mail pessoal |
| Source | $$$ | 4,9 · 336 | só e-mail pessoal |
| Reflets | $$$ | 4,9 · 272 | só Gmail |

**Falta outro dado:**

| Casa | Nota · avaliações | Falta |
|---|---|---|
| L'Écorce | 4,9 · 637 | preço não aparece no Google (junho: contact@lecorce.com) |
| Fogo | 4,9 · 495 | preço não aparece no Google |
| Les Petits Crus | 4,8 · 636 · $$$ | horários ausentes ou genéricos |
| Les Planeurs | 4,7 · 527 · $$$ | horários · já no catálogo, despublicada |
| M by Mo Bachir | 4,6 · 424 · $$$ | site não respondeu · já no catálogo |

## C. Já no catálogo, abaixo da nota de corte (decisão do fundador)

| Casa | Preço | Nota · avaliações |
|---|---|---|
| Les Jardins de l'Opéra | $$$$ | 4,1 · 843 |
| Le Bibent | $$$ | 4,2 · 2.244 |

Estão publicadas. Com a barra de 4,5, não entrariam hoje.

## Estado das 20 casas de Toulouse que já temos (fato, site público em 25/11)

**Correção de 26/11:** a frase original deste trecho dizia que 11 casas estavam publicadas sem foto. Estava errada. A contagem de 25/11 procurava imagens `.jpg`/`.png` no HTML e não lia o campo de imagens da ficha.

Conferido em 26/11 pelo campo `images` de cada página: as 13 fichas de Toulouse no ar têm capa e galeria próprias, hospedadas em `media.theworldkeys.com`. Onze têm capa + 3 fotos; La Compagnie Française e Prima Fabbrica têm 8. Os arquivos abrem (HTTP 200, 57 a 142 KB). Três endereços testados (les-crulottes, maison-sarment, cecile) não mostram ficha.

Consequência: a Michel Sarran **não** precisa das fotos captadas; a ficha já tem capa + 3. O que ela tem fora do padrão é só o texto. O arquivo de auditoria de 24/09 que marcava `images` como faltando em quase todas está desatualizado ou mede outro campo.

## Leitura

- **Suposição:** para um plano como o de Paris, o que importa é casa que confirma pedido. Nenhuma casa de Toulouse foi medida nisso; não consegui consultar as reservas (banco fora de alcance).
- Toulouse rende menos que o critério pede: 8 em 124. O gargalo é e-mail próprio, depois foto.
- O grupo B tem 24 casas premium a uma peça. Fechar essa peça é trabalho manual e sem custo de API: procurar o e-mail na página de contato ou de menções legais, e pedir a foto à casa (o que é envio externo e exige aprovação).

## Não feito

- Textos das fichas (parte cara; só depois da escolha das casas).
- Dedupe pelo banco e medida de quais casas confirmam pedidos.
- Casas da região fora da comuna (Blagnac, Balma, Colomiers e arredores): a busca ficou nos CEPs 31000 a 31500.
