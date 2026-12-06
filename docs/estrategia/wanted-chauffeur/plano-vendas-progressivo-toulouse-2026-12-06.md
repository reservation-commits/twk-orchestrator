# Wanted Chauffeur · Toulouse — plano progressivo de vendas (06/12/2026)

Escrito a pedido do Márlon em 06/12/2026. Um carro, um motorista, cinco preços aprovados. O plano cresce por degraus: cada degrau tem uma meta contada em corridas pagas, e só o resultado medido abre o degrau seguinte. Nada aqui custa dinheiro antes de o degrau anterior ter pago.

**Rótulos:** FATO = verificado no repositório ou decidido pelo fundador · PROPOSTA = minha, espera o sim · LACUNA = não sei, precisa ser conferido.

---

## 0. O que é "infalível" aqui

Nenhum plano de vendas acerta todas as apostas. O que pode ser infalível é o **motor**, e ele tem quatro peças:

1. **Toda corrida tem um código de origem** (`WTD-<porta>-XXXX`, já gravado por `reservas.js`). Em 30 dias sabemos qual porta paga e qual só dá trabalho.
2. **Nenhum euro antes da prova.** Impulsionar vídeo, imprimir cartão, chip, segundo carro: tudo tem um número que destrava, escrito abaixo.
3. **Segunda-feira, 10 minutos, 5 números** (corridas pagas, euros, mensagens « c'est combien ? », pedidos recusados por agenda, seguidores novos). Sem os 5 números, a semana não existiu.
4. **Porta que não produz em 30 dias é trocada**, nunca mantida por orgulho. Porta que produz recebe o dobro de atenção.

Esse motor é o que uma agência cobraria caro para montar. O nosso já está construído: página de reserva com agenda, aviso ao Julien, confirmação e lembrete ao cliente pela Meta, estúdio diário de conteúdo, leitor do Instagram, rastreio de cliques do e-mail, carta aos hotéis aprovada. O que falta é ligar e vender.

---

## 1. Onde estamos (FATO, 06/12)

| Peça | Estado |
|---|---|
| Carro, Julien, carta VTC, empresa | prontos, em Toulouse |
| Preços | aprovados em 16/11: Transfer 80 € · Mise à disposition 90 €/h (mín. 2 h) · Night Ride 250 € · Game Night 350 € · Soirée 390 € + jantar. Preço por carro, até 6 |
| Carta aos hotéis | aprovada; 4 enviadas em 30/11 (La Cour des Consuls, Grand Hôtel de l'Opéra, Grand Balcon, Mama Shelter). FirstName Toulouse pendente de e-mail da recepção. 10 % ao concierge por corrida |
| Página /ride | corrigida no repositório; **no ar só na prévia da Central**; `ride.theworldkeys.com` sem DNS; o link da bio ainda é o `wa.me` do Julien |
| Número da marca | o do Julien, +33 7 81 93 72 70, até o chip (decisão de 30/11) |
| Estúdio Viral | produz um pacote por dia desde 20/11; **o Julien não recebe o link** (faltam variáveis no Easypanel) |
| Olheiro do Instagram | construído, desligado |
| Semana 1 de vídeos (2 a 8/12) e banco de 20 ideias | escritos, entregues em arquivo |
| Corridas com código | **zero** registradas. Corridas privadas do Julien fora do sistema: LACUNA |

Tradução: a fábrica está montada e a loja está com a porta fechada. O Degrau 0 é abrir a porta.

---

## 2. Os cinco degraus

### Degrau 0 — Abrir a porta (6 a 31/12/2026) · custo 0 €

**Meta:** 10 corridas pagas com código até 10/01/2027, ou 2.500 €. Só isso.

**O que fazemos, por pessoa**

| Quem | O quê | Pronto quando |
|---|---|---|
| Fundador | Variáveis no Easypanel (`WC_*`, `CHAUFFEUR_CONFIRMA_*`, `ARIA_TEAM_ALERT_SECRET`, `ESTUDIO_AVISAR=on`, `IG_ACCESS_TOKEN`) e Deploy da Central | o Julien recebe o primeiro link do Estúdio no WhatsApp |
| Lucas / dev | DNS de `ride.theworldkeys.com` apontando para a página | a página abre no celular fora da Central |
| Márlon | Link da bio e do e-mail trocados para a /ride; telefonema de confirmação aos 4 hotéis (em francês, da mesma conversa do e-mail); e-mail ao FirstName; aviso da Noël Ride aos que responderem | cada hotel tem uma linha na planilha: respondeu / pediu / silêncio |
| Julien | Deixa o cartão com QR na recepção dos 5 hotéis (ele está em Toulouse, nós não); publica 1 Reel por dia às 7:00 PM da semana pronta; responde o WhatsApp com nome, hora e valor | 7 Reels publicados, cada pedido com código |
| Márlon | Perfil **Google Business « Wanted Chauffeur · chauffeur privé Toulouse »** com fotos do carro, os 5 preços e o link da /ride (o Julien cria a conta, nós escrevemos) | aparece em « chauffeur privé Toulouse » no Google Maps |

**Por que o Google antes de qualquer anúncio.** Quem procura « chauffeur privé Toulouse » ou « VTC aéroport Blagnac » às 11 da noite está com o cartão na mão. É de graça, e cada corrida vira uma avaliação com nome da cidade. É a porta que trabalha enquanto o Julien dirige.

**Dezembro tem três datas que vendem sozinhas (FATO do plano v4; conferir na véspera):**

- Marché de Noël do Capitole até 27/12 → **Noël Ride**, 250 € o carro, 42 € por pessoa a 6. Peças prontas em `offre-noel-ride-2026-11-30.md`.
- Stade Toulousain × Toulon, 26/12, Ernest-Wallon → **Match Day**, 90 €/h, mín. 2 h. Vídeo « Jour de match » já escrito.
- **Réveillon 31/12** → Night Ride das 10:00 PM à 1:00 AM. Preço: PROPOSTA de tabela especial (3 h, 600 €, 100 € por pessoa a 6). Decisão do fundador.

**Exemplo de como a primeira corrida acontece.** Quinta 18/12, 6:40 PM. A recepção do Grand Balcon escreve no WhatsApp: « Bonsoir, une famille de 5 voudrait la Noël Ride ce soir vers 9:00 PM, au nom de Mme Lefèvre. » O Julien responde: « Confirmé : Noël Ride, 9:00 PM devant l'hôtel, au nom de Mme Lefèvre, 250 € la voiture. Référence WTD-H-7K2M. » Ele registra no painel `/chauffeur` com origem H (hotel). Segunda-feira, a planilha mostra: 1 corrida, 250 €, porta hotel, 25 € ao Grand Balcon. É a primeira linha de um negócio.

**Bon cadeau de Noël (PROPOSTA, decisão do fundador).** Um « bon » Game Night ou Noël Ride vendido antes do Natal, pago por link Stripe (a TWK já tem Stripe e o Atlas espelha). Vende em dezembro o que o Julien só dirige em janeiro, o mês mais frio. Texto de 3 linhas na /ride e um story por dia de 15 a 24/12. Validade 6 meses, nome de quem embarca no bon.

**Se o Degrau 0 não bater:** não paramos, diagnosticamos por porta. 20 vídeos e zero « c'est combien ? » → o formato muda (o Estúdio troca o pilar, não o Julien). 5 hotéis e zero pedido → telefone em vez de e-mail, e o Julien visita a recepção com o carro na porta. Zero busca no Google → fotos e avaliações.

---

### Degrau 1 — Uma corrida por dia (janeiro e fevereiro de 2027) · custo ≤ 150 €

**Destravado por:** Degrau 0 batido. **Meta:** 30 corridas pagas por mês, dois meses seguidos, com pelo menos duas portas produzindo.

Janeiro e fevereiro são os meses mais fracos do ano para noite e turismo. É de propósito: construímos as portas que não dependem da estação.

**Porta 1 · Redes.** 1 Reel por dia (já é o ritmo do Estúdio), Trial Reels para formato novo, mesmo vídeo no TikTok (o Julien cria a conta; nós escrevemos a bio). Olheiro ligado: toda segunda sabemos quais 3 Reels trouxeram pedidos, e o Estúdio repete o que funcionou. Regra de prova em duas semanas: repetir os 2 formatos com mais « c'est combien ? », cortar o que não deu nenhum.

**Porta 2 · Hotéis, de 5 para 15.** Segunda leva com a mesma carta aprovada, um por um, cada mensagem aprovada pelo fundador. Alvos a verificar (LACUNA de contatos): Hôtel Albert 1er, Hôtel des Beaux-Arts, Crowne Plaza Toulouse, Hôtel Garonne, Mercure Wilson, Novotel Compans-Caffarelli, Hôtel de Brienne, Hôtel Innes, NH Toulouse Airport, Hôtel Le Capitole. Nos de aeroporto, a oferta é o Transfer de 80 € (o táxi cobra 25 a 40 €; vendemos o carro, não o trajeto: 6 lugares, bagagem, pancarta com o nome).

**Porta 3 · Restaurantes das Carmes e Victor Hugo.** Cinco casas recebem um cartão para a mesa: « Après le dîner, la voiture attend dehors. » É a **Soirée** (390 € + jantar) e é a única porta em que a The World Keys entra com o que já sabe fazer: reservar a mesa. LACUNA: quantas casas de Toulouse estão no catálogo da plataforma, e quantas confirmam pedidos (critério do Guardião: ≥ 4 pedidos em 90 dias, ≥ 50 % aceitos).

**Porta 4 · Contas de empresa.** Três contas-piloto com fatura mensal: uma agência de eventos de Toulouse, um hotel de negócios de Blagnac que recebe fornecedores do setor aeronáutico, uma empresa que traz visitantes toda semana. Oferta: Transfer 80 € e Mise à disposition 90 €/h, nome do passageiro em cada corrida, uma fatura por mês. PROPOSTA de regra: conta de empresa paga depois da corrida; cliente avulso paga no dia.

**Porta 5 · Grupos.** Toulouse é cidade universitária (ordem de grandeza: mais de 100 mil estudantes; LACUNA o número exato). A **Game Night** é o único produto da cidade para 6 amigos com PS5 em movimento: aniversário, EVG/EVJF, fim de prova. Peça: um carrossel « Combien à six ? » por semana, e resposta pronta no WhatsApp com os 3 horários livres da agenda (a agenda já responde isso).

**Data do degrau:** Saint-Valentin, 14/02 → Night Ride a dois, mesmo preço de 250 € (o carro é o mesmo). Peça sai em 1/02.

**Exemplo de uma semana boa de fevereiro.** Segunda: Transfer Blagnac → Cour des Consuls, 80 €, origem H. Terça: nada. Quarta: Game Night de aniversário vinda do Reel « Qui joue en premier ? », 350 €, origem I. Quinta: Mise à disposition 3 h para uma agência (visita a cliente em Colomiers), 270 €, origem E. Sexta: Night Ride de casal, 250 €, origem G (Google). Sábado: Soirée aos Carmes com mesa reservada pela TWK, 390 €, origem R. Domingo: Transfer de volta, 80 €. Sete dias, 6 corridas, 1.420 €, cinco portas diferentes. Isso é « uma por dia ».

**O que o Degrau 1 destrava ao bater:** 5 €/dia no Reel campeão da semana (só com Olheiro ligado há 7 dias; parar se custar mais de 1 € por seguidor ou 30 € por pedido); 200 cartões A6 com QR (≈ 60 €); chip e WhatsApp Business da marca.

---

### Degrau 2 — Carro cheio (março a junho de 2027) · custo ≤ 300 €/mês

**Destravado por:** 30 corridas/mês por dois meses. **Meta:** 60 corridas por mês, e pelo menos 15 pedidos por mês recusados por falta de agenda.

O segundo número é o importante. Um carro cheio não é o fim: é a prova de que existe demanda para o segundo. A agenda já devolve « 409 · agenda » quando o horário está tomado; cada recusa é registrada como `perdido`, motivo agenda. É esse contador que decide o Degrau 3.

**O que muda**

- **A Aria atende o WhatsApp do Wanted em primeira linha** (PROPOSTA). Perguntas de preço, horários livres, como funciona a bordo, em francês e inglês, pela mesma porta de saída que ela já usa (`outboundGate`). O pedido cai em `reservas.js`; o Julien só confirma pelo link. Hoje o gargalo das 7:00 PM é o Julien responder enquanto dirige.
- **Congressos.** Calendário do MEETT e do Centre de Congrès Pierre Baudis para o semestre; oferta ao organizador: lotes de Transfer e Mise à disposition para palestrantes, fatura única. LACUNA: calendário 2027.
- **Casamentos (maio a setembro).** Carro dos noivos e navette dos convidados, sob devis a 90 €/h. Um Reel por mês com o carro de portas abertas diante de uma igreja de Toulouse (sem casal, sem termo de imagem).
- **Marketplaces de experiência** (PROPOSTA a verificar): listar a Game Night numa plataforma de presentes e experiências. Custa comissão por venda (ordem de 20 a 25 %), nunca fixo. Vale se o custo por corrida ficar abaixo do que gastamos por corrida vinda do Instagram.
- **Parrainage** (PROPOSTA, é valor a cliente, decisão do fundador): quem indica ganha 10 % na próxima corrida. Código do cliente já existe: é a referência da reserva.
- **Verão:** Fête de la musique 21/06, Rio Loco em junho, finais do Top 14 (conferir datas e se o Stade joga em casa).

**Exemplo de um sábado cheio em maio.** 10:00 AM transfer de um casamento (Blagnac → Hôtel), 80 €. 2:00 PM Mise à disposition 3 h com os noivos para fotos, 270 €. 7:00 PM Soirée para 6 aos Carmes, 390 €. 11:00 PM pedido de Night Ride recusado: agenda tomada, registrado como perdido. Dia: 740 €, uma recusa contada. Vinte sábados assim e o segundo carro deixa de ser sonho e vira conta.

---

### Degrau 3 — Segundo carro (quando o contador mandar; previsão 2.º semestre de 2027)

**Destravado por:** 60 corridas/mês por dois meses **e** ≥ 15 recusas por agenda por mês. **Meta:** dois carros, 100 corridas por mês por três meses.

- **Conta que decide**, não opinião: recusas do mês × ticket médio do mês ≥ custo mensal do segundo carro (leasing + seguro + motorista). Se der, compra-se; se não der, continua-se vendendo com um.
- **Dois modelos de motorista**, decisão jurídica antes de qualquer anúncio: funcionário da SAS (simples, fatura única); ou VTC parceiro sob a marca, o que transforma a TWK em **centrale de réservation** (declaração anual à DGITM, verificação documental; o doc de premissa de 08/10 já mapeou isso).
- **Divisão de produto:** carro 1 fica com a noite (Game Night, Night Ride, Soirée), carro 2 com o dia (Transfer, Mise à disposition, contas de empresa). Dois carros não competem pela mesma hora.
- Tudo o que o Degrau 0 ligou já serve ao segundo carro sem novo código: agenda, confirmação, lembretes, Estúdio, hotéis.

---

### Degrau 4 — Segunda cidade (2028) · onde moram os milhões

**Destravado por:** dois carros a 100 corridas/mês por três meses. **Meta:** o mesmo motor em uma segunda cidade, sem o Márlon e o Lucas refazerem nada.

O que a The World Keys tem de valioso não é o carro: é o **motor**. Página de reserva com agenda, confirmação pela Meta, estúdio de conteúdo que aprende com a conta, carta aos hotéis, atendimento da Aria, contador de origem. Isso se replica por cidade em dias, não em meses.

- **Modelo (PROPOSTA):** em cada cidade, um motorista-CEO local com o próprio carro, sob a marca e o motor da TWK. A TWK vende, confirma, faz o conteúdo e cuida dos hotéis; fica com 20 a 25 % de cada corrida (é o take rate padrão do mercado, verificado em 08/10: Bolt 24 %, GetYourGuide 20 a 30 %).
- **Critério de cidade:** aeroporto com voos de negócios, hotéis 4 e 5 estrelas no centro, estádio ou arena com calendário, universidade grande, noite com restaurantes a pé. Bordeaux (2 h de trem de Toulouse) é a candidata óbvia; depois Montpellier e Lyon. LACUNA: tudo por verificar.
- **A conta, como hipótese declarada:** 10 cidades × 2 carros × 60 corridas × 150 € de ticket médio = **2,16 M€ por ano de volume**, dos quais 20 a 25 % ficam com a TWK. Esse número não é meta; é o tamanho do que o motor permite se cada degrau bater. Ninguém promete esse valor a ninguém antes de o Degrau 3 fechar.

---

## 3. A conta por degrau (exemplo, não meta de caixa)

Mix de exemplo com os preços aprovados: 1/3 Transfer, 1/4 Mise à disposition de 2 h, 1/5 Night Ride, 1/6 Game Night, o resto Soirée.

| Degrau | Período | Corridas/mês | Faturamento/mês (ordem de grandeza) | Gasto novo |
|---|---|---|---|---|
| 0 | dez/26 | 10 no total | 2.500 € | 0 € |
| 1 | jan–fev/27 | 30 | 4.500 a 5.500 € | ≤ 150 € |
| 2 | mar–jun/27 | 60 | 9.000 a 11.000 € | ≤ 300 €/mês |
| 3 | 2.º sem/27 | 100 (2 carros) | 15.000 a 18.000 € | 2.º carro, pago pelas recusas |
| 4 | 2028 | 60 por carro, por cidade | 2,16 M€/ano a 10 cidades (hipótese) | motorista-CEO local |

Fixo do Julien e da empresa não está aqui (o doc de 08/10 estimou ≈ 5.300 €/mês para a estrutura de então; LACUNA para Toulouse). A planilha de margem é tarefa do Atlas quando houver 30 corridas registradas.

---

## 4. Calendário de demanda de Toulouse (conferir cada data na véspera)

| Quando | O quê | Produto | Peça |
|---|---|---|---|
| até 27/12 | Marché de Noël do Capitole | Noël Ride 250 € | pronta |
| 26/12 | Stade Toulousain × Toulon | Match Day 90 €/h | pronta |
| 31/12 | Réveillon | Night Ride especial (preço a decidir) | a escrever |
| jan–jun | Top 14 e Champions Cup em casa | Match Day | 1 Reel por jogo em casa |
| 14/02 | Saint-Valentin | Night Ride a dois | a escrever em 1/02 |
| mar–jun | congressos MEETT e Pierre Baudis | Transfer em lote | carta ao organizador |
| mai–set | casamentos | devis 90 €/h | 1 Reel/mês |
| 21/06 | Fête de la musique | Night Ride | a escrever |
| junho | Rio Loco | Mise à disposition | a conferir |
| set | rentrée estudantil | Game Night | carrossel « Combien à six ? » |
| nov/dez 2027 | Toulouse Game Show (MEETT) e Marché de Noël | Game Night, Noël Ride | repetir 2026 com números |

---

## 5. Os cinco riscos que matam o plano, e o antídoto de cada um

1. **Uma pessoa faz tudo.** O Julien dirige, filma, publica e responde. Antídoto: o Estúdio entrega o vídeo pronto para filmar, a Aria assume o WhatsApp no Degrau 2, a agenda recusa sozinha. O Julien só dirige, filma 12 segundos e confirma por link.
2. **A página fora do ar.** Dezoito legendas dizem « lien en bio » e o link ainda é um `wa.me` sem código. Antídoto: DNS e Deploy são a primeira linha do Degrau 0; sem eles, nenhum número do plano é medível.
3. **Janeiro vazio.** Antídoto: bon cadeau vendido em dezembro, contas de empresa e Transfer de aeroporto, que não têm estação.
4. **Silêncio dos hotéis.** E-mail enviado não é hotel conquistado. Antídoto: telefone no dia seguinte, cartão na recepção pelo Julien, 10 % pagos corrida a corrida e mostrados na primeira fatura.
5. **Dependência de uma rede.** Se o Instagram muda o algoritmo, a porta fecha. Antídoto: cinco portas desde o Degrau 1; nenhuma pode passar de 50 % das corridas sem que as outras cresçam.

Regras que continuam valendo em toda peça: nunca prometer prazo de resposta (só « nous confirmons par écrit »); nome de quem embarca em toda reserva; LEDs só com o carro parado; nunca o nome do jogo; nenhuma compra de seguidor; hora sempre em AM/PM; reembolso, desconto ou cortesia é sempre decisão do fundador.

---

## 6. Decisões suas (fundador)

| # | Decisão | Degrau | Minha recomendação |
|---|---|---|---|
| 1 | Variáveis no Easypanel + Deploy da Central | 0 | esta semana; sem isso nada é medido |
| 2 | DNS de `ride.theworldkeys.com` (Lucas/dev) | 0 | esta semana |
| 3 | Bon cadeau de Noël pago por link Stripe | 0 | sim, validade 6 meses |
| 4 | Preço do Réveillon | 0 | 600 € por 3 h (PROPOSTA) |
| 5 | Perfil Google Business em nome do Julien | 0 | sim, com os 5 preços |
| 6 | Conta de empresa paga depois da corrida | 1 | sim, só para contas com fatura mensal |
| 7 | Conta TikTok criada pelo Julien | 1 | sim, mesmo vídeo |
| 8 | Aria na primeira linha do WhatsApp do Wanted | 2 | sim, com `outboundGate` |
| 9 | Parrainage 10 % (valor a cliente) | 2 | sim, só após 30 corridas/mês |
| 10 | Marketplaces de experiência | 2 | testar uma, 60 dias |
| 11 | Funcionário ou VTC parceiro no 2.º carro | 3 | advogado antes |
| 12 | Modelo de cidade (motorista-CEO sob a marca) | 4 | só depois do Degrau 3 |

---

## 7. O que entra no COMPASSO (só com o seu ok)

Cards para o Márlon e para o Lucas, nunca para o Julien: Google Business (textos e fotos), telefonema aos 4 hotéis, e-mail ao FirstName, texto do bon cadeau e link Stripe, peça do Réveillon, lista dos 10 hotéis da segunda leva com contatos verificados, lista das 5 casas das Carmes, 3 alvos de conta de empresa, ligar o Olheiro, Aria no WhatsApp do Wanted (Degrau 2), planilha de margem (Atlas, após 30 corridas).

Toda segunda, o relato dos 5 números vai ao Márlon pelo despacho da Regência, com origem verificável: `reservas.js` para corridas, euros e recusas; Olheiro para seguidores; contagem do WhatsApp para « c'est combien ? » até a Aria assumir.
