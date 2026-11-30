# Prompt — personagem do Wanted Chauffeur nas artes

Regra (Márlon, 17/11/2026): em toda arte o motorista é o personagem do avatar do @wantedchauffeur. Qualquer outro motorista é substituído, mantendo a pose pedida.

Regra (Márlon, 30/11/2026): **o rosto do Julien é sempre agradável.** Sorriso leve, sobrancelhas relaxadas, olhar para a estrada ou de relance ao passageiro, como um anfitrião recebendo um convidado. Nunca cenho franzido, dentes cerrados, cara de raiva ou olhar fixo e duro na câmera. A `bd.webp` de 17/11 errava nisso no painel inferior direito; **corrigida em 30/11** (arte nova gerada pelo Márlon, 938 × 1677, Julien sorrindo; a antiga ficou em `bd-v2-2026-11-17-serio.webp`). Publicada no artifact e copiada para a /ride.

## Prompt para regenerar SÓ o painel do motorista (mesma moldura, mesmo recorte)

Colar no gerador de imagens que fez a ilustração, junto com o avatar `julien.webp` (1240 × 1240) como referência de personagem:

```
Comic-book illustration in the style of GTA Vice City loading screens, bold black outlines, flat cel shading, neon pink/orange/violet palette.
Interior of a black Tesla Model X at night, seen from the passenger seat: the CHAUFFEUR at the wheel in three-quarter view, city lights and palm trees blurred through the windshield.
The chauffeur is EXACTLY this character (reference image): bald shaved head, full dark beard, light blue suit jacket, pink open-collar shirt, one hand on the wheel. No hair, no black suit.
EXPRESSION: warm, relaxed and confident, a slight friendly smile, soft eyebrows, eyes on the road with a hint of a glance toward the passenger. Welcoming, like a host greeting a guest. NOT angry, NOT stern, no frown, no clenched jaw.
Same framing, same angle and same crop as the original bottom-right panel. Vertical panel, 3:4. No text.
```

## Prompt para refazer a BD inteira com o rosto certo

É o caminho mais simples para a página e o artifact: substitui `bd.webp` de uma vez, sem montagem.

```
Same comic layout as before (pool scene, masked crew, hero shot of the black Tesla Model X with falcon doors open at sunset, gamer under a starry car ceiling, chauffeur at the wheel).
Keep every pose, camera angle and crop unchanged. The chauffeur is this character (reference image): bald shaved head, full dark beard, light blue suit, pink shirt.
Change ONLY his expression in the driving panel: warm, relaxed, slight friendly smile, soft eyebrows, welcoming. Not angry, not stern, no frown.
```

Depois de gerar: salvar como `bd.webp` (BD inteira) ou `julien-volant.webp` (só o painel) nesta pasta e avisar. A página `/ride` (`orchestrator/sites/wanted-chauffeur-ride/public/img/`) e o artifact são republicados a partir daqui.

## Alta definição (pedido do Márlon, 17/11)

A `bd.jpg` tem 894 × 1600 px. Na página ela só fica nítida se cada painel for mostrado perto do tamanho real; qualquer recorte ampliado fica embaçado. Para a versão final, pedir ao gerador a imagem em **2x ou 4x** (botão « Upscale » do próprio gerador, ou um upscaler como Upscayl, grátis, ou Topaz) e guardar aqui como `bd@2x.jpg` (≥ 1800 × 3200 px). Melhor ainda: gerar cada painel como imagem separada, em alta, com o personagem certo.
