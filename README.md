# Prova Cabal

Um jogo de investigação policial em **3D visto de cima (top-down)** ambientado em **2010**, combinando dedução pura no estilo *Scene Investigators* / *The Painscreek Killings* com inspeções em close-up em pixel art no estilo *Papers, Please* e ritmo policial dinâmico inspirado em *The Precinct*.

---

## Conceito

* **Dedução sem "pegar na mão":** Sem interrogatórios ao vivo nem setas mágicas apontando o culpado. Você investiga a cena do crime, coleta vestígios físicos e digitais, analisa contradições nos depoimentos recebidos por e-mail e monta sua tese para pedir o mandado ao Juiz.
* **Cenas autocontidas (*Scene Investigators*):** Cada missão concentra todas as pistas necessárias no local da ocorrência (incluindo documentos, eletrônicos, vestígios ocultos e indícios externos).
* **Inspeções em Close-Up (*Papers, Please*):** Ao examinar um objeto, a câmera abre uma cena detalhada em pixel art da mesa, do computador, do painel eletrônico ou da evidência física, com texto corrido e interatividade direta.
* **Telefone do Detetive (2010):** Um smartphone de 2010 no bolso para ler e-mails com o B.O. e depoimentos, acompanhar atualizações das evidências, cruzar a linha do tempo e consultar placas no sistema **INFOPOL**.

---

## Stack Técnica

| Camada | Tecnologia | Função |
| :--- | :--- | :--- |
| **Linguagem** | TypeScript | Tipagem forte entre motor 3D e interface |
| **Motor 3D** | Three.js | Cena top-down 3D, lanterna UV (`SpotLight`), colisão AABB e troca de cenas |
| **Interface** | React | Telefone 2010, modais close-up, HUD e formulários |
| **Estado** | Zustand | Ponte leve entre Three.js e React |
| **Build (Dev)** | Vite | Ambiente rápido no navegador |
| **Futuro (Fase 5)** | Rapier3D + Tauri | Física veicular e empacotamento desktop `.exe` |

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
* **`N` / `Tab`:** Abrir/fechar o **Telefone do Detetive** (E-mails, Evidências, Timeline e INFOPOL)
* **`Esc`:** Fechar inspeção ou janela aberta

---

## Roadmap

1. **Fase 1 — A Rua e o Boneco:** Setup Vite + React + TS + Three.js + Zustand, rua simples, colisão AABB e contador de FPS. *(Concluída)*
2. **Fase 2 — Interiores e Interação Data-Driven:** Transição de cenas com fade, carregamento via JSON e inspeção `[E]`. *(Concluída)*
3. **Fase 3 — Primeiro Caso Jogável (MVP):** Caso 01 completo (*O Latrocínio da Rua das Acácias*), cenas close-up estilo *Papers, Please*, Telefone 2010 com INFOPOL e Formulário de Mandado. *(Em andamento)*
4. **Fase 4 — Gerador Procedural de Casos:** Gerador determinístico de casos em TypeScript + Validador automático de solvabilidade.
5. **Fase 5 — Expansão, Ação e Empacotamento:** Cidade ampliada, delegacia com departamentos, viaturas (Rapier3D), Ato 2 (perseguição/prisão), modelos `.glb` e Tauri.
