# Blueprint do Projeto: Jogo de Investigação Policial (Cidade Top-Down 3D + Interiores em Primeira Pessoa)

## 1. Conceito e Referências
Um jogo de investigação policial com **duas perspectivas**: a cidade em **3D vista de cima (top-down)** e os locais de investigação em **primeira pessoa**. Combina dedução pura sem "pegar na mão" com um ritmo de gameplay policial leve e dinâmico.

* **The Painscreek Killings / Scene Investigators:** Interiores em primeira pessoa com exploração livre. Dedução baseada em provas físicas, documentos e observação do ambiente.
* **The Precinct:** Cidade em 3D vista de cima, atmosfera urbana, patrulha/deslocamento e ação pontual na hora da prisão.
* **L.A. Noire:** Estrutura de carreira em delegacia/escritório dividida por departamentos (Furtos, Narcóticos, Homicídios, Pessoas Desaparecidas).

### Por que primeira pessoa nos interiores
* **Imersão:** O jogador está dentro da cena do crime, não olhando uma maquete.
* **Sem facilitação:** Na vista de cima, o cômodo inteiro aparece de uma vez e a investigação vira "passar o olho". Em primeira pessoa, observar o ambiente passa a ser parte da dedução.

---

## 2. Pilares de Design

### Ritmo em Dois Atos
1. **Ato 1 — Investigação (Calmo/Cerebral):** O jogador vai até os locais, explora em primeira pessoa, coleta provas, lê depoimentos escritos, cruza informações e retorna ao escritório.
2. **Validação (O Juiz como "Prova Real"):** No escritório, o jogador preenche um **Formulário de Pedido de Mandado** (marcando suspeito, prova principal, motivação/detalhes). O sistema avalia com pontuação parcial (ex: `8/10`):
   * **Aprovado:** Acertou os pilares obrigatórios. O juiz emite o mandado (acertos extras rendem bônus de reputação).
   * **Negado:** Provas insuficientes ou culpado errado. O jogador volta à rua para revisar pistas.
3. **Ato 2 — Execução (Ação):** Com o mandado em mãos, o jogador vai até o suspeito para efetuar a prisão, que pode resultar em rendição ou fuga/perseguição.

### Investigação Justa em Primeira Pessoa
Tirar a visão geral do cômodo não pode virar caça a pixel:
* **Redundância:** Cada conclusão obrigatória pode ser alcançada por mais de uma prova (no Caso 01, o atraso do alarme aparece nos depoimentos, no relógio do painel **e** no laudo do legista).
* **Tamanho e posição:** Nenhuma prova essencial é menor que um objeto de mão, e todas ficam em lugares lógicos e visíveis.
* **Feedback discreto:** A mira muda levemente ao olhar para algo examinável, sem contornos brilhantes.
* **Leitura no exame:** De longe, os documentos são ilegíveis; o texto é lido com o papel na mão e transcrito no painel ao lado. Esse também é o momento de coletar a pista.
* **Inspeção 3D:** Objetos de mão flutuam na frente da câmera e podem ser girados; a câmera vai até os objetos fixos (`interior/Inspection.ts`). O que a pista descreve precisa estar visível no modelo.
* **Playtest:** Como os casos são escritos à mão, testar com outras pessoas é a ferramenta principal para calibrar a dificuldade.

### Decisões-Chave de Escopo e Performance
* **Casos escritos à mão:** O jogo é uma **sequência de casos autorais**. O gerador procedural fica para o futuro.
* **Sem interrogatórios ao vivo:** Substituídos por **depoimentos escritos** (colhidos pela polícia ou encontrados). O jogador pega contradições comparando o texto com provas físicas.
* **Dois formatos de caso:** Casos que já chegam com suspeitos e depoimentos iniciais, e casos "do zero" onde o jogador descobre quem está envolvido a partir da cena do crime.
* **Simulação leve:** Apenas os **5 a 10 NPCs envolvidos** no caso atual possuem dados profundos. O resto da cidade são figurantes leves.
* **Interiores separados:** Entrar em casas ou estabelecimentos usa uma transição (fade + cartão com local e horário), durante a qual a cena interna é montada e os shaders são compilados. O jogador surge na porta olhando para dentro; um clique inicia a exploração.
* **Arquitetura Data-Driven:** A narrativa de cada caso (pistas, depoimentos, timeline, mandado) fica em JSON. A estrutura dos cômodos (paredes, aberturas, piso) e a posição de cada objeto também ficam no JSON; o código gera a geometria e carrega os modelos `.glb` dos objetos.

---

## 3. Arquitetura e Stack Técnica

Projetada para ser **code-first no VS Code**, facilitando o trabalho com agentes de IA e economizando tokens. Isso vale também para os cenários: a estrutura dos cômodos é descrita em dados e gerada em código, e só os modelos dos objetos vêm de arquivos `.glb`.

| Camada | Tecnologia | Função no Projeto |
| :--- | :--- | :--- |
| **Linguagem** | TypeScript | Linguagem única para o motor 3D e para a interface, garantindo tipagem forte. |
| **Motor 3D** | Three.js | Um único renderizador com dois modos: câmera vista de cima seguindo o detetive na cidade e câmera em primeira pessoa (pointer lock) nos interiores. Loop principal, troca de cenas, colisão simples (AABB) e raycast de interação. |
| **Cenários** | Code-first + `.glb` | Ver "Fluxo de Cenários" abaixo. |
| **Interface (UI)** | React | Camada transparente sobre o Canvas para HUD, telefone, quadro de investigação, exame de objetos e formulário de mandado. |
| **Estado** | Zustand | Ponte leve entre Three.js e React (atualiza a UI apenas quando um evento ocorre, nunca a 60 FPS). |
| **Build (Dev)** | Vite | Ambiente de desenvolvimento rápido no navegador (sem precisar do Tauri no início). |
| **Empacotamento (Futuro)** | Tauri (Rust) | Acoplado apenas nas fases finais para gerar o `.exe` leve e ler/gravar saves e JSONs no disco via plugins nativos. **Nenhuma lógica de jogo roda em Rust.** Medir cedo o desempenho do WebGL no WebKit (Mac/Linux). |
| **Física (Futuro)** | Rapier3D | Adicionado apenas na fase de direção de veículos e perseguições. |

### Motor em Modos
O `Engine` é um orquestrador que cuida do input global, dos bloqueios da store (modais abertos), das transições e do FPS, delegando para modos que implementam a interface `GameMode` (`step / getFocusedInteractable / onResize / dispose`):
* **`StreetMode`:** câmera vista de cima seguindo o detetive, interação por proximidade com as portas. Prédios entre a câmera e o jogador ficam translúcidos.
* **`FpInteriorMode`:** câmera em primeira pessoa, interação por raycast a partir do centro da tela.

Os dados de jogo de cada cena (colisão, interativos, spawn) ficam em `scenes/sceneData.ts`, separados do desenho. O `PixelRenderer` (um `WebGLRenderer` + render target em baixa resolução + dithering) é criado uma vez e usado pelos dois modos. Abrir qualquer modal libera o pointer lock; ao fechar, um "clique para continuar" o recupera.

### Fluxo de Cenários
Cada tipo de conteúdo é feito com a ferramenta que rende mais:
* **Estrutura em código:** Paredes, piso, teto, portas e janelas são gerados por um construtor de cômodos a partir da descrição no JSON (ex: "parede norte com janela de 2,6 m em x = 0,2"). Fica versionado no git e funciona bem com agentes de IA.
* **Objetos de kits `.glb`:** Móveis e objetos comuns (mesa, cadeira, estante, pia, lixeira) vêm de kits CC0 (ex: Kenney, Quaternius, Poly Haven). O código carrega e posiciona cada modelo conforme o JSON.
* **Blender só quando precisar:** Objetos únicos de pista que não existem em kits (ex: a estatueta de bronze). Poucos por caso.
* **Modo editor (só em desenvolvimento):** Dentro do jogo, uma câmera livre e `TransformControls` do Three.js permitem arrastar e girar objetos na cena; um botão copia o JSON com as posições atualizadas. Com o hot reload do Vite, isso substitui um editor de fases externo e evita ajustar coordenadas às cegas.

### Estrutura de Pastas Sugerida
```text
src/
├── game/              # Lógica 3D pura (Three.js, sem React)
│   ├── Engine.ts      # Orquestrador: loop, input, transições, troca de modo
│   ├── modes/         # GameMode, StreetMode (vista de cima) e FpInteriorMode (1ª pessoa)
│   ├── render/        # PixelRenderer (render pixelado + dither) e texturas geradas em código
│   ├── scenes/        # Dados de jogo das cenas: colisão, interativos, prédios da rua
│   ├── street/        # Rua 3D: fachadas por estilo, mobiliário urbano e personagens low-poly
│   ├── interior/      # Objetos dos interiores (hoje formas simples; depois .glb de kits)
│   ├── editor/        # (futuro) Modo editor: câmera livre, TransformControls, exportar JSON
│   ├── collision.ts   # Colisão AABB com deslizamento
│   └── CaseManager.ts # Leitura do JSON do caso, pistas e validação
├── ui/                # Telas em React (sobrepostas ao Canvas)
│   ├── HUD.tsx        # FPS, mira, prompts de interação e fade de transição
│   ├── Notebook.tsx   # Telefone 2010: e-mails, depoimentos, INFOPOL
│   ├── InvestigationBoard.tsx
│   ├── InspectModal.tsx / AlarmModal.tsx / PcModal.tsx
│   └── WarrantForm.tsx# Formulário de Pedido de Mandado (avaliação do Juiz)
├── store/             # Zustand (estado compartilhado entre Game e UI)
├── data/              # Casos em JSON escritos à mão
└── App.tsx            # Ponto de entrada que une Canvas + UI
public/
└── models/            # Modelos .glb dos objetos (kits CC0 e peças únicas)
```

---

## 4. Roadmap — Passo a Passo (Fatia Vertical)

A estratégia é validar a diversão e a performance cedo, construindo uma peça de cada vez.

### Fases 1 a 3: Concluídas
* Rua, movimentação, colisão AABB e contador de FPS.
* Interiores data-driven com fade e inspeção `[E]`.
* Caso 01 completo (*A Última Visita da Casa 14*): exame de objetos, Telefone 2010, INFOPOL, Quadro de Investigação, 2ª DP e Formulário de Mandado.
* Feitas num motor isométrico 2D provisório, já substituído pelo motor 3D. Toda a camada React, a store e o JSON do caso foram mantidos.

### Fase 4: Interiores em Primeira Pessoa
* **Protótipo:** Escritório da Casa 14 em Three.js com cenário sem acabamento, movimento `WASD` + mouse, colisão AABB, raycast de interação chamando os mesmos callbacks dos modais atuais, pointer lock integrado ao telefone, quadro, PC e exame de objetos. *(Feito, com Casa 14 e 2ª DP inteiras em geometria simples.)*
* **Marco de validação:** Sem a visão geral do cômodo, a dedução continua justa e divertida?
* **Direção de arte:** Teste em um cômodo para definir o estilo dos interiores e uma paleta compartilhada com a cidade.
* **Fluxo de produção:** Construtor de cômodos em código, carregamento de objetos `.glb` de kits e modo editor para posicionar objetos e exportar o JSON. Ajustar o schema do caso (altura, rotação, fixação na parede/chão/superfície) e refazer o layout em escala humana.
* **Conteúdo:** Casa 14 completa e 2ª DP em primeira pessoa.

### Fase 5: Cidade 3D estilo *The Precinct*
* Migrar a rua para Three.js com câmera vista de cima seguindo o detetive, só a pé.
* Iluminação dos postes, chuva, ciclo Entardecer / Noite / Dia e transição para os interiores.
* *(Primeira versão feita em geometria simples. Falta: modelos de kits, mais variedade de fachadas e a decisão final de direção de arte.)*

### Fase 6: Sequência de Casos
* Montar o Caso 02 em diante a partir dos roteiros em `casos/`, reaproveitando o construtor de cômodos, os kits de objetos e o modo editor.
* Seleção/progressão entre casos (hoje o `CaseManager` carrega só o `case_01.json`) e sistema de save.

### Fase 7: Expansão, Ação e Empacotamento
* Expandir o mapa (vários quarteirões + delegacia com progressão por departamentos).
* Adicionar direção de veículos (integrando Rapier3D) e o **Ato 2** (ir prender o suspeito com chance de fuga).
* Acoplar o **Tauri** para gerar o executável `.exe` e salvar progresso/casos localmente.

### Futuro: Gerador Procedural de Casos
* Gerador **determinístico** em TypeScript baseado em templates de crime e grafo de pistas (construído de trás para frente: culpado -> provas -> pistas iniciais).
* **Validador de Solvabilidade** automático para garantir que nenhum caso gerado tenha becos sem saída.
* Mesmo formato JSON dos casos autorais. Em primeira pessoa, exigirá cômodos-modelo e peças pré-montadas.

---

## 5. Controle de Escopo (O que NÃO fazer agora)
* **Não** instalar Tauri, Rust ou Rapier3D antes da Fase 7.
* **Não** trabalhar no gerador procedural enquanto a sequência de casos autorais não estiver de pé.
* **Não** criar sistema de diálogo ou interrogatório procedural.
* **Não** simular rotinas em tempo real para NPCs fora do caso.
* **Não** depender de IA generativa em tempo real para criar a lógica dos casos.
