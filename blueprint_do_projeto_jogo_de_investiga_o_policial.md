# Blueprint do Projeto: Jogo de Investigação Policial (Top-Down 3D)

## 1. Conceito e Referências
Um jogo de investigação policial em **3D visto de cima (top-down)** que combina dedução pura sem "pegar na mão" com um ritmo de gameplay policial leve e dinâmico.

* **The Painscreek Killings / Scene Investigators:** Dedução baseada em provas físicas, documentos e observação do ambiente.
* **The Precinct:** Visual 3D visto de cima, atmosfera urbana, patrulha/deslocamento e ação pontual na hora da prisão.
* **L.A. Noire:** Estrutura de carreira em delegacia/escritório dividida por departamentos (Furtos, Narcóticos, Homicídios, Pessoas Desaparecidas).

---

## 2. Pilares de Design

### Ritmo em Dois Atos
1. **Ato 1 — Investigação (Calmo/Cerebral):** O jogador vai até os locais, coleta provas, lê depoimentos escritos, cruza informações e retorna ao escritório.
2. **Validação (O Juiz como "Prova Real"):** No escritório, o jogador preenche um **Formulário de Pedido de Mandado** (marcando suspeito, prova principal, motivação/detalhes). O sistema avalia com pontuação parcial (ex: `8/10`):
   * **Aprovado:** Acertou os pilares obrigatórios. O juiz emite o mandado (acertos extras rendem bônus de reputação).
   * **Negado:** Provas insuficientes ou culpado errado. O jogador volta à rua para revisar pistas.
3. **Ato 2 — Execução (Ação):** Com o mandado em mãos, o jogador vai até o suspeito para efetuar a prisão, que pode resultar em rendição ou fuga/perseguição.

### Decisões-Chave de Escopo e Performance
* **Sem interrogatórios ao vivo:** Substituídos por **depoimentos escritos** (colhidos pela polícia ou encontrados). O jogador pega contradições comparando o texto com provas físicas.
* **Dois formatos de caso:** Casos que já chegam com suspeitos e depoimentos iniciais, e casos "do zero" onde o jogador descobre quem está envolvido a partir da cena do crime.
* **Simulação leve:** Apenas os **5 a 10 NPCs envolvidos** no caso atual possuem dados profundos. O resto da cidade são figurantes leves.
* **Interiores separados:** Entrar em casas ou estabelecimentos usa uma transição rápida (*loading*), descarregando a rua da memória para manter o jogo leve.
* **Arquitetura Data-Driven (JSON):** Todo caso (escrito à mão, gerado proceduralmente ou importado externamente no futuro) segue o mesmo formato de dados em JSON.

---

## 3. Arquitetura e Stack Técnica

Projetada para ser **100% code-first no VS Code**, facilitando o trabalho com agentes de IA (Antigravity) e economizando tokens.

| Camada | Tecnologia | Função no Projeto |
| :--- | :--- | :--- |
| **Linguagem** | TypeScript | Linguagem única para o motor 3D e para a interface, garantindo tipagem forte. |
| **Motor 3D** | Three.js | Loop principal (`requestAnimationFrame`), renderização 3D, câmera top-down, troca de cenas e colisão simples (AABB). |
| **Interface (UI)** | React | Camada transparente sobre o Canvas para HUD, contador de FPS, pasta de depoimentos, caderno de pistas e formulário de mandado. |
| **Estado** | Zustand | Ponte leve entre Three.js e React (atualiza a UI apenas quando um evento ocorre, nunca a 60 FPS). |
| **Build (Dev)** | Vite | Ambiente de desenvolvimento rápido no navegador (sem precisar do Tauri no início). |
| **Empacotamento (Futuro)** | Tauri (Rust) | Acoplado apenas nas fases finais para gerar o `.exe` leve e ler/gravar saves e JSONs no disco via plugins nativos. **Nenhuma lógica de jogo roda em Rust.** |
| **Física (Futuro)** | Rapier3D | Adicionado apenas na fase de direção de veículos e perseguições. |

### Estrutura de Pastas Sugerida
```text
src/
├── game/              # Lógica 3D pura (Three.js, sem React)
│   ├── Engine.ts      # Loop 60 FPS, renderer, iluminação e câmera
│   ├── Player.ts      # Movimentação e colisão AABB simples
│   ├── SceneLoader.ts # Carregamento de cenas (rua <-> interior com fade)
│   └── CaseManager.ts # Leitura do JSON do caso, spawn de pistas e validação
├── ui/                # Telas em React (sobrepostas ao Canvas)
│   ├── HUD.tsx        # Contador de FPS e prompts de interação ("[E] Examinar")
│   ├── Notebook.tsx   # Pistas coletadas e depoimentos escritos
│   └── WarrantForm.tsx# Formulário de Pedido de Mandado (avaliação do Juiz)
├── store/             # Zustand (estado compartilhado entre Game e UI)
├── data/              # Casos em JSON (escritos à mão e templates procedurais)
└── App.tsx            # Ponto de entrada que une Canvas + UI
```

---

## 4. Roadmap — Passo a Passo (Fatia Vertical)

A estratégia é validar a diversão e a performance cedo, construindo uma peça de cada vez:

### Fase 1: A Rua e o Boneco (Protótipo Visual e Performance)
* Configurar projeto base com **Vite + React + TypeScript + Three.js + Zustand**.
* Criar uma rua simples usando formas geométricas básicas (cubos para casas, plano para rua/calçada).
* Implementar movimentação do personagem, câmera top-down suave e colisão simples (AABB).
* Adicionar **contador de FPS** na HUD para monitorar performance desde o dia 1.

### Fase 2: Interiores e Interação Data-Driven
* Criar gatilho na porta de uma casa para fazer transição (*fade*/loading) para a cena interna.
* Popular o interior (gavetas, mesa, cofre, papéis) lendo as posições e conteúdos de um arquivo `case_01.json` escrito à mão.
* Implementar interação básica (`[E]`) para examinar objetos e enviar pistas para o `Notebook` (React).

### Fase 3: Primeiro Caso Jogável de Ponta a Ponta (MVP)
* Escrever 1 caso completo de furto ou homicídio simples no `case_01.json` (com depoimentos escritos + provas físicas contraditórias).
* Construir o **Formulário de Mandado** (`WarrantForm.tsx`) com lógica de avaliação parcial (Aprovado / Negado).
* **Marco de validação:** Testar se o loop central de investigar -> deduzir -> preencher mandado é divertido.

### Fase 4: Gerador Procedural de Casos
* Criar um gerador **determinístico** em TypeScript baseado em templates de crime e grafo de pistas (construído de trás para frente: culpado -> provas -> pistas iniciais).
* Criar um **Validador de Solvabilidade** automático para garantir que nenhum caso gerado tenha becos sem saída ou pistas faltando.
* Fazer o gerador cuspir exatamente o mesmo formato JSON da Fase 3.

### Fase 5: Expansão de Cidade, Ação e Empacotamento
* Expandir o mapa (vários quarteirões + escritório/delegacia com progressão por departamentos).
* Adicionar direção de veículos (integrando Rapier3D) e o **Ato 2** (ir prender o suspeito com chance de fuga).
* Substituir blocos de protótipo por modelos 3D (`.glb`) leves.
* Acoplar o **Tauri** para gerar o executável `.exe` e salvar progresso/casos localmente.

---

## 5. Controle de Escopo (O que NÃO fazer agora)
* **Não** instalar Tauri, Rust ou Rapier3D antes da Fase 5.
* **Não** criar sistema de diálogo ou interrogatório procedural.
* **Não** simular rotinas em tempo real para NPCs fora do caso.
* **Não** depender de IA generativa em tempo real para criar a lógica dos casos (pode ser usada no futuro apenas para textos opcionais ou suporte a casos externos da comunidade).