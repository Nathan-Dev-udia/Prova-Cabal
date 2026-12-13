# Caso 01: O Latrocínio da Rua das Acácias (2010)

**Ambientação:** Ano de **2010**. O detetive já recebe o Boletim de Ocorrência, os depoimentos colhidos pela equipe e atualizações do caso diretamente por e-mail no **Telefone** enquanto investiga a cena do crime no estilo *Scene Investigators* (tudo o que é necessário para resolver o caso está dentro e ao redor da Casa 14).

**Premissa:** Roberto Nogueira (58), dono de uma distribuidora local, é encontrado morto no escritório de casa (Casa 14) na terça-feira às 07h30. O Boletim de Ocorrência inicial aponta latrocínio (assalto seguido de morte): a janela dos fundos está quebrada, o cofre está aberto e vazio, e o celular da vítima sumiu.

---

## 1. As Ferramentas do Jogo Exercitadas

| Ferramenta | Onde roda | Papel neste caso |
| :--- | :--- | :--- |
| **Telefone do Detetive (`[N]`)** | React (UI 2010) | Receber o B.O. e os depoimentos dos 3 suspeitos por e-mail, revisar evidências, cruzar horários na Timeline e consultar placas no **INFOPOL**. |
| **Inspeção / Close-Up (`[E]`)** | Three.js + Modal *Papers, Please* | Abrir cenas detalhadas dos objetos físicos (corpo, cacos na janela, quadro, gaveta, lixeira, recado da vizinha). |
| **Lanterna (`[F]`)** | Three.js (`SpotLight`) | Iluminar ambientes escuros durante a exploração da casa. |
| **Painel do Alarme** | Three.js + UI Eletrônica | Consultar logs cronológicos (`19:28`, `20:50`, `21:15`, `07:31`) e status dos sensores. |
| **Computador de Mesa (2010)** | Three.js + UI CRT + Menu Iniciar | Ver a mesa completa, usar o post-it com dica, quebrar o PIN (`1408`) e abrir e-mail + planilha de auditoria. |
| **Formulário de Mandado** | React (Delegacia) | Juntar as conclusões e anexar as provas para avaliação do Juiz. |

---

## 2. Os Suspeitos (Recebidos por E-mail no Telefone)

* **Lucas Nogueira (Sobrinho, 26 anos) — Pista falsa forte:** Tem dívidas de jogo. No depoimento, admite que foi à casa do tio na segunda às 19h00, discutiu feio por dinheiro e saiu batendo a porta às 19h30 para pegar o ônibus. Jura que não voltou.
* **Sônia Prado (Governanta, 49 anos) — Segredo paralelo:** Chegou às 07h30 com sua cópia da chave, viu o corpo e a janela quebrada, e chamou a polícia sem tocar em nada. *(No escritório, o jogador acha um bilhete revelando que ela pegou R$ 500 da gaveta na semana anterior — serve para gerar desconfiança se o jogador não checar os horários).*
* **Carlos Vasconcelos (Sócio, 54 anos) — O Culpado:** Afirma no depoimento que não vai à casa de Roberto desde sexta-feira e que passou toda a noite de segunda em casa vendo futebol, sem tirar o carro da garagem.

---

## 3. Cadeia de Pistas e Contradições (Casa 14 Autocontida)

Todas as provas estão distribuídas pelos 4 ambientes da Casa 14 (**Sala/Entrada**, **Escritório**, **Lavabo** e **Área de Serviço**) com redundância lógica:

1. **A farsa do arrombamento (Janela dos Fundos — Escritório):** Ao examinar a janela dos fundos, quase todos os cacos de vidro estão do lado de fora, no quintal. A janela foi quebrada de dentro para fora para fingir um assalto.
2. **A linha do tempo real (Painel do Alarme — Sala):** O registro digital derruba a tese de invasão e inocenta Lucas:
   * `19:28` — Porta da frente aberta por dentro (bate com a saída de Lucas).
   * `20:50` — Porta da frente aberta por dentro (Roberto deixou um conhecido entrar).
   * `21:15` — Sensor de quebra de vidro dos fundos disparado (o arrombamento forjado aconteceu depois da chegada do visitante).
   * `07:31` — Porta aberta com a chave da governanta.
3. **A arma escondida à vista (Escritório e Lavabo):** Na estante do escritório, uma estatueta pesada de bronze apresenta manchas avermelhadas escuras parcialmente apagadas nos sulcos da base — e há resíduos escuros diluídos ao redor do ralo do lavabo.
4. **O motivo no PC da vítima (Mesa do Escritório):** O computador pede uma senha de 4 dígitos com um post-it indicando `"Aniversário da firma"`. O quadro comemorativo na parede marca `"Nogueira & Vasconcelos — Fundada em 14/08"` (`1408`). No correio eletrônico e planilha:
   * Planilha `Auditoria_Q4.xls` apontando **R$ 240.000,00** desviados por Carlos.
   * E-mail de Roberto para Carlos na segunda às 17h40: *"Descobri o rombo. Esteja aqui às 20h45 hoje. Se não resolvermos, vou à delegacia amanhã."*
5. **O roubo que não existiu (Lixeira — Área de Serviço):** Na lixeira da área de serviço dos fundos, um saco preto esconde os relógios "roubados" do cofre, o celular quebrado da vítima e uma nota fiscal de farmácia das `21:32` (curativos e antisséptico — o assassino cortou a mão ao estourar o vidro da janela). Do cofre, só sumiu de fato a pasta de contratos originais.
6. **A quebra do álibi (Recado na Entrada + INFOPOL no Telefone):** Na mesinha da entrada há um recado deixado pela vizinha da frente anotando um sedã cinza, placa `BRA-4E29`, estacionado em frente à Casa 14 entre `20:45` e `21:20`. Ao consultar `BRA-4E29` no app **INFOPOL** do Telefone, o sistema retorna: **Proprietário: Carlos Vasconcelos**.

---

## 4. O Pedido de Mandado (A Prova Real)

Com as provas reunidas, o jogador preenche o formulário para o Juiz avaliar (pontuação de 0 a 10):

### Requisitos obrigatórios (para o Juiz aprovar o mandado)
* **Suspeito:** Carlos Vasconcelos.
* **Natureza real:** Homicídio com cena forjada *(marcar "Latrocínio" gera reprovação)*.
* **Prova principal contra o álibi:** Consulta da placa `BRA-4E29` ou E-mail de confronto das 20h45.

### Pontos extras (bônus de reputação/carreira)
* **Arma do crime:** Estatueta de bronze.
* **Motivação:** Encobrir desvio financeiro na distribuidora.
* **Prova da encenação:** Vidros no lado de fora ou Relógios/celular descartados na lixeira.

---

## 5. Ato 2: O Cumprimento do Mandado (Clima *The Precinct*)

Com o mandado carimbado pelo Juiz, o jogo vira a chave para a ação. Você recebe a localização de Carlos (na distribuidora ou saindo de um prédio no fim da rua). Ao abordá-lo com o mandado, ele tenta fugir a pé pelos becos da rua — forçando uma perseguição curta para derrubá-lo e algemá-lo. Um detalhe visual fecha o caso com elegância: **ele está com um curativo branco na mão direita**, confirmando o corte na janela.
