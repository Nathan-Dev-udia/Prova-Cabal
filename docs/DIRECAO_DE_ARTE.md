# Direção de Arte e Estética — *Prova Cabal*

Este documento registra o estilo visual atualmente implementado no projeto e serve de guia para a criação e evolução de cenários, veículos, personagens, materiais e interface.

---

## 1. Identidade Visual: "Hi-Bit 3D" Neo-Noir Brasileiro (2010)

O jogo combina duas referências de câmera com uma única estética unificada em Three.js:

* **Cidade vista de cima (*The Precinct*):** Câmera inclinada (`CAMERA_OFFSET = (0, 17, 13)`, ~52°) seguindo o detetive a pé ou câmera de perseguição (`CHASE_DISTANCE = 8.5`, `CHASE_HEIGHT = 4.2`) ao dirigir. O foco é leitura imediata de quarteirões, fachadas, calçadas, veículos e pontos de interesse.
* **Interiores em primeira pessoa (*The Painscreek Killings* / *Scene Investigators*):** Exploração livre (`EYE_HEIGHT = 1.62` m) com iluminação atmosférica contida, sombras marcadas e inspeção direta dos objetos na cena.
* **Referências visuais de alvo:** `ref/o63gbj_270p.png` (rua chuvosa à noite com o detetive de sobretudo, viatura da Polícia Civil preta e branca, orelhão e carros populares) e `ref/mly290_270p.png` (escritório em primeira pessoa com madeira quente, janela com vidro quebrado, luz fria externa e piso em taco/tapete persa).

> **Princípio central:** Sem fotorrealismo pesado. A imagem nasce da combinação entre **geometria low-poly com silhuetas bem definidas**, **texturas pixeladas em `NearestFilter`**, **iluminação contrastada** e **pós-processamento em baixa resolução com dithering Bayer 4×4**.

---

## 2. Pipeline de Renderização (`PixelRenderer.ts`)

Rua e interiores compartilham exatamente o mesmo pipeline em [`src/game/render/PixelRenderer.ts`](../src/game/render/PixelRenderer.ts):

1. **Render Target em baixa resolução:**
   * Resoluções internas disponíveis (altura fixa, largura proporcional ao aspect ratio): `270p`, **`360p` (padrão)** e `480p` (`RENDER_HEIGHTS = [270, 360, 480]`, alternável com a tecla `V`).
   * `antialias: false`, `setPixelRatio(1)` e `image-rendering: pixelated` no `<canvas>`.
   * Filtragem `THREE.NearestFilter` (sem suavização) para preservar bordas de pixel nítidas ao ampliar o frame para a tela inteira.
2. **Sombras duras:**
   * `THREE.BasicShadowMap` — sombras sem suavização, com recorte duro e serrilhado que conversa com a estética pixelada.
   * Na rua, o sol/lua usa mapa `1024×1024` acompanhando o jogador (`±20` m), e a lanterna usa `512×512`.
3. **Shader de Pós-Processamento (`POST_FRAGMENT`):**
   * Converte linear → `sRGB` (`toSRGB`).
   * Aplica **grade neo-noir**: sombras puxam levemente para azul frio (`col * vec3(0.9, 0.96, 1.1)` misturado via `smoothstep(0.12, 0.55, luma)`), mantendo as altas luzes quentes e cores de destaque íntegras.
   * Aplica **dithering ordenado Bayer 4×4** com quantização por canal em **`COLOR_LEVELS = 14`** níveis (alternável com a tecla `B`).

---

## 3. Geometria, Escala e Modelagem Low-Poly

* **Escala métrica real:** `1 unidade = 1 metro`.
  * Personagem: ~`1,82 m` (`~1,95 m` com chapéu fedora).
  * Calçada: `SIDEWALK_HEIGHT = 0,15 m`; largura da pista: `ROAD_HALF_WIDTH * 2 = 9,24 m`.
  * Pé-direito dos interiores: `WALL_H = 2,6 m`.
  * Veículos: hatches ~`3,65–3,88 m`, sedãs/picapes ~`4,20–4,36 m`, furgão ~`4,62 m`.
* **Vocabulário de formas (`meshKit.ts`, `characters.ts`, `facades.ts`, `vehicles.ts`):**
  * Primitivas prismáticas (`BoxGeometry`), extrusões sem chanfro (`ExtrudeGeometry` com `bevelEnabled: false`), cilindros facetados de **6 a 8 segmentos** (postes, troncos, rodas, caixas d'água) e `IcosahedronGeometry(..., 0)` com `flatShading: true` para copas de árvores.
  * **Hierarquia de detalhes:** tudo o que for menor que ~3–5 cm na rua tende a sumir ou virar ruído em `360p` com dithering. Por isso, a leitura vem de:
    1. **Silhueta e proporção** (ex.: perfil do teto e capô dos carros, chapéu e sobretudo do detetive, telhados de duas águas com beiral);
    2. **Blocos de cor e contraste de material** (barrado escuro de umidade na base das fachadas, portas brancas na viatura preta, frisos e para-choques);
    3. **Saliências reais** em vez de pintura chapada (molduras de janela, peitoril, caixilhos, retrovisores, para-choques, colunas e santo-antônio).

---

## 4. Materiais e Texturas Procedurais (`pixelTextures.ts`)

### Materiais Three.js
| Tipo de Material | Onde Usar | Observação |
| :--- | :--- | :--- |
| `MeshLambertMaterial` | Padrão geral (paredes, madeira, carrocerias, roupas, folhagem, pisos, asfalto) | Resposta difusa limpa sem reflexo especular dependente da câmera. |
| `MeshPhongMaterial` | Poças de água na rua (`shininess: 40`, specular `#2a323c`) | Pequeno reflexo molhado localizado nas poças. |
| `MeshBasicMaterial` | Elementos emissivos/autoiluminados: faróis, lanternas traseiras, giroflex, lâmpadas dos postes, letreiros luminosos, fita zebrada | Mantém cor viva mesmo no escuro e sob quantização. |

### Texturas em Código (`makePixelTexture` e derivados)
* Canvas `32×32` com `NearestFilter` (`generateMipmaps = false`, `SRGBColorSpace`) e ruído determinístico via `seededRandom(seed)`.
* **10 padrões base** em [`src/game/render/pixelTextures.ts`](../src/game/render/pixelTextures.ts):
  * `planks` (tábuas/taco de madeira com juntas e veios)
  * `tiles` (azulejo/ladrilho 8×8 com rejunte)
  * `plaster` / `concrete` (reboco manchado e trincas)
  * `rug` (tapete com borda e losangos)
  * `grass` (gramado com variações verticais)
  * `roof` (telha colonial em fileiras sombreadas)
  * `asphalt` (granulação escura/clara)
  * `paving` (lajotas de calçada `16×16`)
  * `rollup` (porta de enrolar metálica com frisos)
* **Texturas gráficas em pixel:** `makeSignTexture`, `makeVerticalSignTexture` (letreiros de comércio e neon), `makeTapeTexture` (fita de isolamento preta/amarela), `makeStripeTexture` (toldos listrados), `makeGraffitiTexture` (pichações), `makeFlagTexture`, além de decalques de veículo (ex.: faixa `"POLÍCIA"` / `"PERÍCIA"`) e documentos legíveis em close (`makeDocumentTexture`, `makePlaqueTexture`).

---

## 5. Paleta, Iluminação e Clima

### Paleta Urbana vs. Acentos
* **Base urbana sóbria e dessaturada:** asfalto grafite (`#2b3038`), poças (`#161b22`), calçadas cinza-concreto (`#6a6e74` / `#8b9098`), fachadas em tons terrosos, ocres, pastéis lavados e cinzas (`#d2c09c`, `#7a6a55`, `#8f5f5a`, `#4f6270`, `#b9bec5`), sempre com **barrado inferior escurecido** (umidade/sujeira).
* **Acentos de luz e polícia (alta legibilidade no escuro):**
  * Luz de poste âmbar quente: `#ffbe6b` (bulbo `#ffd28a`)
  * Janelas acesas internas: `#ffbf66`
  * Lanterna do detetive: `#fff1d6` (rua)
  * Giroflex: vermelho `#ff2020` / `#ff3030` e azul `#2a5bff` / `#3a7bff`
  * Sinalização de cena de crime: fita `#facc15` e cones `#ea580c`

### Ciclo de Horário (`day`, `dusk`, `night`)
Definido em `STREET_LOOKS` ([`src/game/modes/StreetMode.ts`](../src/game/modes/StreetMode.ts)) e `TIME_LOOKS` ([`src/game/modes/FpInteriorMode.ts`](../src/game/modes/FpInteriorMode.ts)):

* **Dia (`day`):** céu `#8fa5ba` (rua) / `#9fb4c9` (interior), sol quente `#fff1d6`, postes desligados, chuva fraca (`rainOpacity: 0.18`).
* **Entardecer (`dusk`):** céu arroxeado `#2f2a42`, sol baixo alaranjado `#ff9e63`, postes acesos (`22`), janelas acendendo (`0.8`), chuva moderada (`0.38`).
* **Noite (`night`):** céu azul-noturno profundo `#0d1524` (rua) / `#060a13` (interior), luz lunar fria `#a3bff5`, postes fortes (`38`), janelas em destaque (`1.3`), giroflex intenso (`16`), chuva marcante (`0.5`).
* **Atmosfera na rua:** `THREE.Fog` acompanhando a cor de fundo (`fogNear: 28–30`, `fogFar: 65–70`), `700` gotas inclinadas em `LineSegments` acompanhando a câmera, e esmaecimento automático (`opacity: 0.2`) dos prédios que ficam entre a câmera e o jogador.

---

## 6. Ambientação Brasil — Ano de 2010

Todos os elementos da cidade e dos casos reforçam o recorte geográfico e temporal:

* **Arquitetura e mobiliário urbano:** casas térreas com telha colonial e caixa d'água de fibra azul no telhado, muros com portão de grade e concertina em espiral, sobrados com sacada, comércios com porta de enrolar metálica e toldos listrados, bar com mesas e cadeiras de plástico vermelhas na calçada, orelhão laranja de fibra, postes de concreto cônicos com cruzeta, transformador e fiação aérea em catenária, placa azul de rua (`R. DAS ACÁCIAS`) e lixeira laranja.
* **Personagens:** detetive em silhueta noir clássica (sobretudo cáqui `#7a6448`, gravata, chapéu fedora) contrastando com policiais militares de 2010 (camisa cinza-azulada, colete tático preto com faixa branca e brasão, boné e coturno).
* **Frota de veículos (2010):** placas cinzas pré-Mercosul (`#9ca3af`), cores realistas de frota urbana (prata, branco, grafite, preto, azul escuro, vermelho queimado, verde musgo, bege/dourado discreto) e silhuetas inspiradas em modelos reais circulando no Brasil em 2010 (implementadas em [`src/game/street/vehicles.ts`](../src/game/street/vehicles.ts)):
  * **Fiat Uno Mille** (hatch quadrado curto, para-choques pretos envolventes)
  * **VW Gol G4/G5** (hatch em cunha com traseira inclinada)
  * **Honda New Civic (8ª geração)** (sedã cab-forward de frente afilada — usado como carro descaracterizado do detetive)
  * **Chevrolet Corsa Classic / sedã popular** (sedã de 3 volumes clássico — base também da viatura sedã preta/branca da Polícia Civil)
  * **Picape compacta (Fiat Strada / VW Saveiro)** (cabine simples, caçamba rebaixada e santo-antônio)
  * **Furgão (Fiat Ducato / Renault Master)** (frente curta inclinada e teto alto — base da van da Polícia/Perícia)
* **Tecnologia nos casos:** monitores CRT bege com interface estilo anos 2000/2010, telefone celular de 2010 com e-mails e anexos `.doc`, consulta telefônica à central INFOPOL.

---

## 7. Diretrizes para Novos Assets (`.glb` e Código)

Ao adicionar modelos `.glb` (kits CC0 ou peças únicas no Blender) ou novos construtores em código:

1. **Proporção e silhueta primeiro:** evite micro-detalhes finos (fios < 3 cm, parafusos, chanfros suaves); eles viram aliasing em `360p`. Use volumes limpos e legíveis à distância.
2. **Materiais:** prefira cores sólidas pouco saturadas (`MeshLambertMaterial` ou equivalente `roughness ~0.9`, `metalness ~0.0` em `.glb`) ou texturas pixeladas pequenas em `NearestFilter`. Evite mapas normais pesados ou PBR espelhado em superfícies secas.
3. **Respeite a luz da cena:** não faça bake de sombras fortes nem coloque cores puras `#000000` ou `#ffffff` em superfícies grandes (mantenha albedo entre ~`#12161c` e ~`#e6e2d3` para o grade e o dithering trabalharem bem).
4. **Teste no jogo:** sempre valide o asset em **Noite** e **Entardecer**, em **`360p` com dithering ligado** (padrão) e também com a **lanterna** apontada para ele.

---

## 8. Interface (UI)

A camada React sobreposta ao canvas (`src/index.css`, `src/ui/`) mistura clareza funcional com estética tátil analógica/retro-2010:

* **Painéis e controles (`.pp-panel`, `.pp-bevel-btn`):** fundo verde-oliva/ardósia escuro (`#262a23`), borda `#575b4f`, relevo biselado em 2px (`#3f443a` / `#151813`), tipografia `ui-monospace` e overlay opcional de scanlines (`.pp-scanlines`).
* **HUD:** cartões translúcidos escuros (`rgba(15, 23, 42, 0.78–0.84)`) com borda sutil e texto claro (`#f1f5f9`), mantendo foco máximo na cena 3D.
* **Gadgets diegéticos:** celular de 2010 inclinado na entrada (`.pp-phone-in`), documentos em papel envelhecido (`#efe8d2`) com tinta azul-marinho escura (`#1d2a4a`), e Quadro de Investigação com cards fotográficos `4:3` capturados diretamente do render pixelado (`PixelRenderer.capture`).
