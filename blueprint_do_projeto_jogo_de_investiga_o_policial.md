# Blueprint do Projeto: Jogo de Investigação Policial (Cidade Top-Down 3D + Interiores em Primeira Pessoa)

## 1. Conceito e Referências
Um jogo de investigação policial com **duas perspectivas**: a cidade em **3D vista de cima (top-down)** e os locais de investigação em **primeira pessoa**. Combina dedução pura sem "pegar na mão" com um ritmo de gameplay policial leve e dinâmico.

* **The Painscreek Killings / Scene Investigators:** Interiores em primeira pessoa com exploração livre. Dedução baseada em provas físicas, documentos e observação do ambiente.
* **The Precinct:** Cidade em 3D vista de cima, atmosfera urbana, patrulha/deslocamento e ação pontual na hora da prisão.
* **Papers, Please:** Close-ups táteis em pixel art para examinar objetos e documentos.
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
* **Redundância:** Cada conclusão obrigatória pode ser alcançada por mais de uma prova (no Caso 01, o álibi cai pela placa **ou** pelo e-mail).
* **Tamanho e posição:** Nenhuma prova essencial é menor que um objeto de mão, e todas ficam em lugares lógicos e visíveis.
* **Feedback discreto:** A mira muda levemente ao olhar para algo examinável, sem contornos brilhantes.
* **Leitura no close-up:** Documentos no mundo 3D são ilegíveis de propósito; o texto é lido no close-up, que também é o momento de coletar a pista.
* **Sem inspeção 3D de objetos:** Não girar objetos na mão — o close-up cumpre esse papel.
* **Playtest:** Como os casos são escritos à mão, testar com outras pessoas é a ferramenta principal para calibrar a dificuldade.

### Decisões-Chave de Escopo e Performance
* **Casos escritos à mão:** O jogo é uma **sequência de casos autorais**. O gerador procedural fica para o futuro.
* **Sem interrogatórios ao vivo:** Substituídos por **depoimentos escritos** (colhidos pela polícia ou encontrados). O jogador pega contradições comparando o texto com provas físicas.
* **Dois formatos de caso:** Casos que já chegam com suspeitos e depoimentos iniciais, e casos "do zero" onde o jogador descobre quem está envolvido a partir da cena do crime.
* **Simulação leve:** Apenas os **5 a 10 NPCs envolvidos** no caso atual possuem dados profundos. O resto da cidade são figurantes leves.
* **Interiores separados:** Entrar em casas ou estabelecimentos usa uma transição (fade + cartão com local e horário), durante a qual a cena interna é montada e os shaders são compilados. O jogador surge na porta olhando para dentro; um clique inicia a exploração.
* **Arquitetura Data-Driven:** A narrativa de cada caso (pistas, depoimentos, timeline, mandado) fica em JSON. A geometria dos cômodos vem de arquivos `.glb`, ligados ao JSON pelo id dos objetos.

---

## 3. Arquitetura e Stack Técnica

Projetada para ser **code-first no VS Code**, facilitando o trabalho com agentes de IA e economizando tokens. Os cenários são a exceção: são montados no Blender.

| Camada | Tecnologia | Função no Projeto |
| :--- | :--- | :--- |
| **Linguagem** | TypeScript | Linguagem única para o motor 3D e para a interface, garantindo tipagem forte. |
| **Motor 3D** | Three.js | Um único renderizador com dois modos: câmera vista de cima seguindo o detetive na cidade e câmera em primeira pessoa (pointer lock) nos interiores. Loop principal, troca de cenas, colisão simples (AABB) e raycast de interação. |
| **Cenários** | Blender → `.glb` | Cômodos e ruas montados no Blender. Objetos interativos recebem nomes por convenção (ex: `clue:obj_statuette`) para o jogo ligá-los ao JSON do caso. |
| **Interface (UI)** | React | Camada transparente sobre o Canvas para HUD, telefone, quadro de investigação, close-ups e formulário de mandado. |
| **Estado** | Zustand | Ponte leve entre Three.js e React (atualiza a UI apenas quando um evento ocorre, nunca a 60 FPS). |
| **Build (Dev)** | Vite | Ambiente de desenvolvimento rápido no navegador (sem precisar do Tauri no início). |
| **Empacotamento (Futuro)** | Tauri (Rust) | Acoplado apenas nas fases finais para gerar o `.exe` leve e ler/gravar saves e JSONs no disco via plugins nativos. **Nenhuma lógica de jogo roda em Rust.** Medir cedo o desempenho do WebGL no WebKit (Mac/Linux). |
| **Física (Futuro)** | Rapier3D | Adicionado apenas na fase de direção de veículos e perseguições. |

### Motor em Modos
O `Engine` vira um orquestrador que cuida do input global, dos bloqueios da store (modais abertos), das transições e do FPS, delegando para modos que implementam `mount / update / render / dispose / getFocusedInteractable`:
* **`StreetMode`:** câmera vista de cima, personagem visível.
* **`FpInteriorMode`:** câmera em primeira pessoa, interação por raycast a partir do centro da tela.

O `WebGLRenderer` é criado uma vez e reaproveitado entre as cenas. Abrir qualquer modal libera o pointer lock; ao fechar, um "clique para continuar" o recupera.

### Estrutura de Pastas Sugerida
```text
src/
├── game/              # Lógica 3D pura (Three.js, sem React)
│   ├── Engine.ts      # Orquestrador: loop, input, transições, troca de modo
│   ├── modes/         # StreetMode (vista de cima) e FpInteriorMode (1ª pessoa)
│   ├── SceneLoader.ts # Carrega .glb e liga objetos nomeados ao JSON do caso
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
└── scenes/            # Cômodos e ruas exportados do Blender (.glb)
```

---

## 4. Roadmap — Passo a Passo (Fatia Vertical)

A estratégia é validar a diversão e a performance cedo, construindo uma peça de cada vez.

### Fases 1 a 3: Concluídas (protótipo isométrico 2D)
* Rua, movimentação, colisão AABB e contador de FPS.
* Interiores data-driven com fade e inspeção `[E]`.
* Caso 01 completo (*O Latrocínio da Rua das Acácias*): close-ups, Telefone 2010, INFOPOL, Quadro de Investigação, 2ª DP e Formulário de Mandado.
* O motor atual (Canvas 2D isométrico) é provisório. Toda a camada React, a store e o JSON do caso continuam valendo.

### Fase 4: Interiores em Primeira Pessoa
* **Protótipo:** Escritório da Casa 14 em Three.js com cenário sem acabamento, movimento `WASD` + mouse, colisão AABB, raycast de interação chamando os mesmos callbacks dos modais atuais, pointer lock integrado ao telefone, quadro, PC e close-ups. A rua isométrica continua como ponto de entrada.
* **Marco de validação:** Sem a visão geral do cômodo, a dedução continua justa e divertida?
* **Direção de arte:** Teste em um cômodo para definir o estilo dos interiores e uma paleta compartilhada com a cidade.
* **Fluxo de produção:** Blender → `.glb` com convenção de nomes + JSON narrativo. Ajustar o schema do caso (altura, rotação, fixação na parede/chão/superfície) e refazer o layout em escala humana.
* **Conteúdo:** Casa 14 completa e 2ª DP em primeira pessoa.

### Fase 5: Cidade 3D estilo *The Precinct*
* Migrar a rua para Three.js com câmera vista de cima seguindo o detetive, só a pé.
* Iluminação dos postes, chuva, ciclo Entardecer / Noite / Dia e transição para os interiores.

### Fase 6: Sequência de Casos
* Escrever o Caso 02 em diante, reaproveitando um kit modular de cenários.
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
* **Não** portar a cidade para 3D antes de validar os interiores em primeira pessoa.
* **Não** criar inspeção 3D de objetos (girar na mão); o close-up cumpre esse papel.
* **Não** trabalhar no gerador procedural enquanto a sequência de casos autorais não estiver de pé.
* **Não** criar sistema de diálogo ou interrogatório procedural.
* **Não** simular rotinas em tempo real para NPCs fora do caso.
* **Não** depender de IA generativa em tempo real para criar a lógica dos casos.
