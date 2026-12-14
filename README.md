# Prova Cabal

Um **"*The Precinct* de detetive"** — jogo de investigação policial ambientado em **2010** com **câmera vista de cima inclinada (top-down)** para explorar a cidade a pé e dirigir viaturas entre a delegacia e as ocorrências, combinando dedução pura no estilo *Scene Investigators* / *The Painscreek Killings* com inspeções em close-up estilo *Papers, Please*.

---

## Direção Visual e Referência Principal

* **Referência central (*The Precinct*):** Câmera vista de cima inclinada com eixos retos na tela, pensada tanto para patrulha e dirigibilidade fluida de viaturas quanto para leitura clara de ruas, quintais e interiores.
* **Visual estilizado neo-noir:** Sem fotorrealismo pesado — foco em atmosfera policial marcante (alternância entre **Entardecer / Noite / Dia**, chuva, iluminação âmbar dos postes, giroflex da viatura e lanterna) e evolução gradual para modelos 3D estilizados leves (`.glb`).
* **Close-ups e ferramentas táteis (*Papers, Please*):** Ao examinar um objeto chave, abre-se uma cena detalhada em pixel art da mesa, computador, alarme ou corpo; no bolso e na delegacia, o jogador conta com um celular de 2010 e um quadro mural livre de investigação.

---

## Conceito

* **Dedução sem "pegar na mão":** Sem interrogatórios ao vivo nem setas mágicas apontando o culpado. Você investiga a cena do crime, coleta vestígios físicos e digitais, cruza contradições nos depoimentos e monta sua própria tese.
* **Cenas autocontidas (*Scene Investigators*):** Cada caso concentra todas as pistas necessárias nos locais da ocorrência (documentos, eletrônicos, vestígios na casa e indícios externos).
* **Inspeções em Close-Up (*Papers, Please*):** Ao examinar objetos como computador, alarme ou cadáver, o jogo exibe uma visão detalhada em tela cheia com interatividade direta.
* **Telefone do Detetive (2010):** Um celular de 2010 no bolso para ler e-mails com anexos `.doc` (Boletim de Ocorrência e depoimentos) e ligar para a central **INFOPOL** para checar placas de veículos.
* **Quadro de Investigação (`[Q]`):** Mural livre com zoom, cards de envolvidos no caso e pistas, post-its adesivos sem poluição visual, ligações com cores personalizáveis, bloco de notas integrado e botão para abrir o telefone lado a lado.
* **2ª DP e Pedido de Mandado:** Com a tese montada, o investigador vai até a sua mesa na **2ª Delegacia de Polícia** para preencher o relatório final e submetê-lo ao Juiz, que retorna quantos campos foram acertados e quantos foram errados sem entregar as respostas.

---

## Stack Técnica

| Camada | Tecnologia | Função |
| :--- | :--- | :--- |
| **Linguagem** | TypeScript | Tipagem forte entre motor do jogo e interface |
| **Motor de Cena** | Canvas 2D / Three.js | Câmera vista de cima, colisão AABB, lanterna, iluminação e troca de cenas *(em transição de protótipo para arquitetura definitiva estilo The Precinct)* |
| **Interface** | React | Telefone 2010, Quadro de Investigação, modais close-up, HUD e Pedido de Mandado |
| **Estado** | Zustand | Ponte leve entre motor do jogo e React |
| **Build (Dev)** | Vite | Ambiente rápido no navegador |
| **Futuro (Fase 5)** | Rapier3D + Tauri | Física veicular das viaturas e empacotamento desktop `.exe` |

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

* **`WASD` / Setas:** Movimentar o detetive
* **`E`:** Entrar/sair de locais e examinar objetos próximos
* **`F`:** Ligar/desligar a **Lanterna**
* **`T`:** Alternar clima / horário do dia (**Entardecer / Noite / Dia**)
* **`N` / `Tab`:** Abrir/fechar o **Telefone do Detetive** (E-mails com anexos `.doc` e Contatos/INFOPOL)
* **`Q`:** Abrir/fechar o **Quadro de Investigação**
* **`Esc`:** Fechar inspeção ou janela aberta

---

## Roadmap

1. **Fase 1 — A Rua e o Boneco:** Setup Vite + React + TS + Three.js + Zustand, rua simples, colisão AABB e contador de FPS. *(Concluída)*
2. **Fase 2 — Interiores e Interação Data-Driven:** Transição de cenas com fade, carregamento via JSON e inspeção `[E]`. *(Concluída)*
3. **Fase 3 — Primeiro Caso Jogável (MVP):** Caso 01 completo (*O Latrocínio da Rua das Acácias*), cenas close-up estilo *Papers, Please*, Telefone 2010 com anexos `.doc` e INFOPOL, Quadro de Investigação, 2ª DP e Formulário de Mandado. *(Concluída)*
4. **Fase 4 — Gerador Procedural de Casos:** Gerador determinístico de casos em TypeScript + Validador automático de solvabilidade.
5. **Fase 5 — Expansão, Ação e Empacotamento:** Cidade ampliada estilo *The Precinct*, delegacia com departamentos, dirigibilidade de viaturas (Rapier3D), Ato 2 (perseguição/prisão), modelos `.glb` e Tauri.
