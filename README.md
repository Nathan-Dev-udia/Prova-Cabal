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

* **`F`:** Ligar/desligar a **Lanterna**
* **`T`:** Alternar clima / horário do dia (**Entardecer / Noite / Dia**)
* **`N` / `Tab`:** Abrir/fechar o **Telefone do Detetive** (E-mails com anexos `.doc` e Contatos/INFOPOL)
* **`Q`:** Abrir/fechar o **Quadro de Investigação**
* **`Esc`:** Fechar inspeção ou janela aberta

Nos interiores em primeira pessoa (protótipo em geometria simples), clique na cena para capturar o mouse:

* **Mouse:** Olhar ao redor
* **`WASD` / Setas:** Andar (`Shift` para correr)
* **`E`:** Examinar o objeto sob a mira
* **Durante um exame:** arrastar gira o objeto (ou olha em volta), a roda do mouse aproxima e `E` ou `Esc` devolve ao lugar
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

## Roadmap

1. **Fase 1 — A Rua e o Boneco:** Setup Vite + React + TS + Zustand, rua simples, colisão AABB e contador de FPS. *(Concluída)*
2. **Fase 2 — Interiores e Interação Data-Driven:** Transição de cenas com fade, carregamento via JSON e inspeção `[E]`. *(Concluída)*
3. **Fase 3 — Primeiro Caso Jogável (MVP):** Caso 01 completo (*A Última Visita da Casa 14*, roteiro em `primeirocaso.md`), exame de objetos em 3D, Telefone 2010 com anexos `.doc` e INFOPOL, Quadro de Investigação, 2ª DP e Formulário de Mandado. *(Concluída no protótipo isométrico 2D; já roda no motor 3D novo)*
4. **Fase 4 — Interiores em Primeira Pessoa:** Protótipo no Escritório da Casa 14 (cenário sem acabamento, raycast, pointer lock integrado aos modais), teste de direção de arte em um cômodo, gerador de cômodos em código + objetos `.glb` de kits, modo editor para posicionar objetos, e depois Casa 14 completa e 2ª DP em primeira pessoa. *(Em andamento: interiores jogáveis em primeira pessoa com geometria simples e render pixelado.)*
5. **Fase 5 — Cidade 3D estilo *The Precinct*:** Migrar a rua para Three.js com câmera vista de cima, só a pé, com iluminação, chuva e transição para os interiores. *(Primeira versão feita em geometria simples: postes, giroflex, chuva, ciclo de horário e prédios translúcidos quando escondem o detetive.)*
6. **Fase 6 — Sequência de Casos:** Caso 02 em diante (roteiros em [`casos/`](casos/README.md)), seleção/progressão entre casos e sistema de save.
7. **Fase 7 — Expansão, Ação e Empacotamento:** Cidade ampliada, delegacia com departamentos, dirigibilidade de viaturas (Rapier3D), Ato 2 (perseguição/prisão) e Tauri.
8. **Futuro — Casos Procedurais:** Gerador determinístico de casos + validador de solvabilidade, no mesmo formato JSON dos casos autorais.
