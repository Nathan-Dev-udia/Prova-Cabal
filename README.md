# Prova Cabal

Um **"*The Precinct* de detetive"** — jogo de investigação policial ambientado em **2010** com **duas perspectivas**: na cidade, **câmera 3D vista de cima** no estilo *The Precinct*, para andar a pé e (no futuro) dirigir viaturas entre a delegacia e as ocorrências; dentro dos locais, **exploração livre em primeira pessoa** no estilo *The Painscreek Killings* / *Scene Investigators*, onde a dedução acontece. Inspeções em exame completam a investigação.

---

## Direção Visual e Referências

* **Cidade (*The Precinct*):** Câmera 3D vista de cima, inclinada, seguindo o detetive. Pensada para leitura clara de ruas e quintais, patrulha a pé e, mais adiante, dirigibilidade de viaturas.
* **Interiores (*The Painscreek Killings* / *Scene Investigators*):** Exploração livre em primeira pessoa (`WASD` + mouse). O jogador precisa **observar** o ambiente para encontrar as provas: não há visão geral do cômodo que entregue tudo de uma vez.
* **Visual estilizado neo-noir:** Sem fotorrealismo pesado — foco em atmosfera policial marcante (alternância entre **Entardecer / Noite / Dia**, chuva, iluminação âmbar dos postes, giroflex da viatura e lanterna), com modelos 3D estilizados leves (`.glb`).
* **Exame dentro da cena:** Nada de telas ilustradas. Objetos de mão saem do lugar e flutuam na frente do detetive, que pode girá-los e aproximá-los; diante de coisas fixas ou grandes, a câmera se aproxima ou se agacha; no computador e na mesa do mandado, o detetive se senta.
* **Guia completo:** Veja a documentação detalhada da estética, pipeline pixelado, paleta e proporções em [`docs/DIRECAO_DE_ARTE.md`](docs/DIRECAO_DE_ARTE.md).

> **Estado atual:** rua e interiores já rodam em Three.js com render pixelado, mas ainda em geometria simples feita em código (sem modelos de kits). O motor isométrico 2D do primeiro protótipo foi removido e continua no histórico do git (commit `b6a16d6`).

---

## Conceito

* **Dedução sem "pegar na mão":** Sem interrogatórios ao vivo nem setas mágicas apontando o culpado. Você investiga a cena do crime, coleta vestígios físicos e digitais, cruza contradições nos depoimentos e monta sua própria tese.
* **Observar faz parte da dedução:** Em primeira pessoa, perceber os cacos de vidro do lado de fora da janela ou a data no quadro da parede já é uma descoberta. Para manter o jogo justo, as provas essenciais têm redundância, ficam em lugares lógicos e visíveis e nunca são menores que um objeto de mão.
* **Cenas autocontidas (*Scene Investigators*):** Cada caso concentra todas as pistas necessárias nos locais da ocorrência (documentos, eletrônicos, vestígios na casa e indícios externos).
* **Casos escritos à mão:** O jogo é uma **sequência de casos autorais**, cada um com cenas montadas e testadas individualmente. Casos procedurais ficam para o futuro.
* **Inspeção em 3D:** O objeto examinado é o próprio modelo da cena, com as anotações num painel ao lado. A foto tirada no exame vai para o card do quadro.
* **Telefone do Detetive (2010):** Um celular de 2010 no bolso para ler e-mails com anexos `.doc` (Boletim de Ocorrência, depoimentos e laudos, que chegam conforme a investigação avança) e ligar para a central **INFOPOL** para checar placas de veículos.
* **Quadro de Investigação (`[Q]`):** Mural livre com zoom, cards de envolvidos no caso e pistas, post-its adesivos sem poluição visual, ligações com cores personalizáveis, bloco de notas integrado, **Linha do Tempo** editável para cruzar e corrigir horários, e botão para abrir o telefone lado a lado.
* **2ª DP e Pedido de Mandado:** Com a tese montada, o investigador vai até a sua mesa na **2ª Delegacia de Polícia** para preencher o relatório final e submetê-lo ao Juiz, que retorna quantos campos foram acertados e quantos foram errados sem entregar as respostas.

---

## Stack Técnica

| Camada | Tecnologia | Função |
| :--- | :--- | :--- |
| **Linguagem** | TypeScript | Tipagem forte entre motor do jogo e interface |
| **Motor 3D** | Three.js | Um único renderizador com dois modos de câmera: vista de cima na cidade e primeira pessoa nos interiores. Colisão AABB, raycast de interação, lanterna, iluminação, chuva e troca de cenas. Render em baixa resolução com dithering, compartilhado pelas duas câmeras |
| **Cenários** | Code-first + `.glb` | Paredes, piso, portas e janelas gerados em código a partir da descrição do cômodo no JSON; móveis e objetos vindos de kits CC0 em `.glb`; Blender só para objetos únicos de pista. Posicionamento ajustado no **modo editor** dentro do jogo |
| **Interface** | React | Telefone 2010, Quadro de Investigação, painel de exame, telas do PC e do alarme, HUD e Pedido de Mandado |
| **Estado** | Zustand | Ponte leve entre motor do jogo e React |
| **Build (Dev)** | Vite | Ambiente rápido no navegador |
| **Futuro** | Rapier3D + Tauri | Física veicular das viaturas e empacotamento desktop `.exe` |

---

## Como Rodar

```bash
npm install
npm run dev
```

Outros scripts disponíveis:

```bash
npm run typecheck   # Verifica tipos TypeScript
npm run build       # Compila TypeScript e gera bundle de produção em dist/
```

---

## Controles

Na rua (câmera vista de cima):

* **`WASD` / Setas:** Andar (`Shift` para correr)
* **Z / C:** Girar a câmera 90° (para ver as fachadas da outra calçada)
* **Roda do mouse:** Zoom da câmera
* **`E`:** Entrar no local cuja porta está marcada pelo losango amarelo

Em qualquer cena:

* **`T`:** Alternar clima / horário do dia (**Entardecer / Noite / Dia**)
* **`N` / `Tab`:** Abrir/fechar o **Telefone do Detetive** (E-mails com anexos `.doc` e Contatos/INFOPOL)
* **`Q`:** Abrir/fechar o **Quadro de Investigação** (também funciona durante um exame para abrir o quadro com o painel **EM EXAME** fixado ao lado)
* **`Esc`:** Fechar inspeção ou janela aberta

Nos interiores em primeira pessoa, clique na cena para capturar o mouse:

* **Mouse:** Olhar ao redor
* **`WASD` / Setas:** Andar (`Shift` para correr)
* **`1`–`4` / Roda do mouse:** Alternar itens na mão (**Mãos / Lanterna / Câmera / Luz Negra**)
* **Clique esquerdo:** Ligar/desligar a **Lanterna** ou **Luz Negra** (já vêm ligadas ao equipar)
* **Câmera equipada:** Segurar **botão direito** mira (leva a câmera ao rosto e abre o visor 4:3); **clique esquerdo** fotografa e salva na galeria do quadro (aplicável em **Cards Desconhecidos `?`** ou importada direto como foto)
* **`E`:** Examinar o objeto sob a mira
* **Durante um exame:** arrastar gira o objeto (ou olha em volta), a roda do mouse aproxima, `Q` abre o quadro com o texto em destaque e `E` ou `Esc` devolve ao lugar
* **`Esc`:** Soltar o mouse. Ao abrir o telefone, o quadro ou um exame, o mouse é liberado automaticamente; um clique retoma a exploração.
* **`V`:** Alternar a resolução interna do render (270p / 360p / 480p) — teste de arte, vale também na rua
* **`B`:** Ligar/desligar o dithering — teste de arte, vale também na rua

### Atalhos de desenvolvimento (só no `npm run dev`)

Parâmetros na URL para abrir direto em um local e posicionar a câmera:

* `?local=casa_14` ou `?local=delegacia_2dp` — entra direto no local
* `?pos=x,z` — posição do jogador em metros (na rua ou, junto com `local`, no interior)
* `&olhar=yaw,pitch` — direção em graus (na rua, só o yaw: para onde o detetive está virado)
* `&tempo=day|dusk|night` — horário
* `&lanterna=1` — lanterna ligada
* `&camera=180` — giro da câmera na rua, em graus (0 = olhando para o norte)

Exemplo: `http://localhost:5173/?local=casa_14&pos=-0.2,1.4&olhar=0,-14&tempo=night&lanterna=1`

---

## Estrutura da Campanha

* **Prólogo / Tutorial (Caso 01 — Furto Qualificado):** O investigador já é respeitado na DP. Está cobrindo as férias de um colega e pega um caso simples de furto em uma joalheria ou escritório. Serve para ensinar a interface: Quadro, Linha do Tempo, INFOPOL e Pedido de Mandado.
* **Ato 1 — Departamento de Homicídios (O Arco do Labirinto):**
  * **Casos 02, 03 e 04:** Os casos já existentes (Hotel 304, Paróquia, Fazenda) ou casos autônomos que acontecem em paralelo. Isso cria o "ruído" de delegacia real: o jogador precisa separar crimes comuns da assinatura do serial killer.
  * **Caso 05 (A Primeira Vítima do Labirinto):** Um homicídio ritualístico/encenado onde o assassino deixa um enigma espacial ou de direção (um "labirinto" de pistas falsas).
  * **Caso 06 (O Desfecho Falso):** O jogador analisa uma nova cena, cruza com o Caso 05 e emite o mandado de prisão para um suspeito que *parece* 100% culpado (tem motivo, não tem álibi e tem uma prova plantada ou circunstancial fortíssima). Caso encerrado, mídia acalmada, investigador promovido/transferido.
* **Ato 2 — Divisão de Incêndios e Narcóticos (Casos 07 a 10):**
  * O jogador muda de ares e aprende novas mecânicas (laudos de fogo, rotas de tráfico, escutas telefônicas, escutas de rádio).
  * **O gancho sutil:** No meio de um caso de Incêndios ou Narcóticos, aparece um detalhe minúsculo que não deveria estar ali — um símbolo, um padrão numérico ou o advogado de um traficante comentando que o preso do "Caso do Labirinto" é um peixe pequeno que assumiu a culpa por medo ou dinheiro.
* **Ato 3 — Retorno a Homicídios (O Verdadeiro Labirinto):**
  * Um novo crime com a assinatura exata acontece enquanto o "culpado" do Caso 06 está na cadeia.
  * O jogador volta para Homicídios e precisa **reabrir os Casos 05 e 06** no Quadro, agora cruzando com o novo crime, para descobrir quem manipulou a investigação desde o início (pode ser um perito, um jornalista, um parente de vítima ou alguém que parecia apenas uma testemunha lá atrás).

---

## Roadmap

1. **Fase 1 — A Rua e o Boneco:** Setup Vite + React + TS + Zustand, rua simples, colisão AABB e contador de FPS. *(Concluída)*
2. **Fase 2 — Interiores e Interação Data-Driven:** Transição de cenas com fade, carregamento via JSON e inspeção `[E]`. *(Concluída)*
3. **Fase 3 — Primeiro Caso Jogável (MVP):** Caso 01 completo (*A Última Visita da Casa 14*, roteiro em `primeirocaso.md`), exame de objetos em 3D, Telefone 2010 com anexos `.doc` e INFOPOL, Quadro de Investigação, 2ª DP e Formulário de Mandado. *(Concluída no protótipo isométrico 2D; já roda no motor 3D novo)*
4. **Fase 4 — Interiores em Primeira Pessoa e Ferramentas de Investigação:** Exploração em primeira pessoa com render pixelado, painel **EM EXAME** integrado ao Quadro (`[Q]` durante o exame), **barrinha de itens (`1`–`4` / Roda)** com modelos 3D na mão (**Lanterna**, **Câmera do Investigador** com animação de mira e galeria para o Quadro, **Luz Negra**), modo editor e acabamento de cenários. *(Em andamento: mecânicas de exploração e ferramentas prontas; faltam vestígios exclusivos de luz negra, acabamento `.glb` e modo editor.)*
5. **Fase 5 — Cidade 3D estilo *The Precinct*:** Migrar a rua para Three.js com câmera vista de cima, só a pé, com iluminação, chuva e transição para os interiores. *(Primeira versão feita em geometria simples: postes, giroflex, chuva, ciclo de horário e prédios translúcidos quando escondem o detetive.)*
6. **Fase 6 — Campanha e Sequência de Casos:** Estruturar a progressão conforme a **Estrutura da Campanha** (Prólogo de Furto Qualificado → Ato 1: casos autônomos + Arco do Labirinto → Ato 2: Incêndios e Narcóticos + gancho sutil → Ato 3: retorno e reabertura dos Casos 05 e 06), com seleção/progressão entre casos, persistência do Quadro entre casos reabertos e sistema de save. *(Próximo passo principal: roteirizar o Prólogo / reordenar os casos de [`casos/`](casos/README.md) e preparar a estrutura de dados do Caso 05.)*
7. **Fase 7 — Expansão, Ação e Empacotamento:** Cidade ampliada, delegacia com departamentos (Homicídios / Incêndios e Narcóticos), novas mecânicas de campo (laudos de fogo, escutas telefônicas/de rádio, vestígios reativos à luz negra), dirigibilidade de viaturas (Rapier3D), perseguição/prisão e Tauri.
8. **Futuro — Casos Procedurais:** Gerador determinístico de casos + validador de solvabilidade, no mesmo formato JSON dos casos autorais.
