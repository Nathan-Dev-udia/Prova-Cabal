# Caso 01: A Última Visita da Casa 14 (2010)

> **Contém a solução.** Os dados jogáveis ficam em `src/data/case_01.json`.

**Premissa:** Um homem é encontrado morto no escritório da arquiteta Clara Nogueira (38) na terça-feira, 19/10/2010. A CNH no bolso identifica **Marcos Tavares (43)**, ex-marido de Clara, contra quem ela tinha medida protetiva renovada dias antes. Janela dos fundos quebrada, cofre aberto com R$ 4 mil intactos, Clara não localizada: a guarnição registra **homicídio premeditado com arrombamento encenado**. O corpo ainda está no local.

**Ideia central:** à primeira vista, tudo parece uma emboscada de Clara (ou do namorado Daniel) que armaram o arrombamento para justificar a morte do ex-marido — reforçada pelo alarme da casa, que está **1 hora atrasado** por causa do horário de verão de 17/10/2010 e coloca a quebra do vidro dentro da janela em que Daniel estava lá. Ao cruzar a física da cena (cacos, sangue, lesões), o INFOPOL e os horários reais, o caso se inverte: **foi uma invasão real de Marcos e legítima defesa de Clara**.

**Foco:** dedução e cruzamento de todas as ferramentas do jogo (Quadro `[Q]`, Linha do Tempo, Telefone/INFOPOL `[N]`, Painel do Alarme, PC da casa e exames da cena). São 10 pontos de exame em lugares óbvios e 1 detalhe complementar (a lixeira de serviço).

---

## 1. A armadilha

| | Alarme ao pé da letra | Com a correção de 1 hora |
| :--- | :--- | :--- |
| Portão dos fundos violado | 21h09 | **22h09** |
| Vidro quebrado | 21h14 | **22h14** |
| Daniel (sedã na porta das 20h45 às 21h20) | Estava na casa na hora da invasão | Já tinha ido embora; às 21h58 passa no pedágio do km 46 |
| Hatch prata `JVM-8160` (parou na esquina às 22h00) | Sem ligação aparente | Chega exatamente antes da violação do portão (22h09) |
| Clara sai pela porta da frente | 21h24 | **22h24** (após o confronto) |
| Lucas (recado da lan house às 22h16) | Sem álibi sólido para o horário corrigido? | Álibi confirmado no exato minuto da invasão |

### Como descobrir o atraso (qualquer um dos caminhos basta)
* Lucas diz que chegou às 19h e saiu às 19h30; a `CAM 01` do DVR confirma. O alarme marca 18:05 e 18:31.
* Sônia chegou às 7h30. O alarme marca 06:31.
* O relógio no visor do painel está uma hora atrás do telefone do detetive e do relógio sincronizado do DVR.
* O legista estima a morte entre 21h30 e 23h30. Um vidro quebrado às 21h14 seria antes da janela do óbito.
* Clara ainda mandou um e-mail às 21h28 e ligou para a advogada às 21h34 (ambos após supostamente ter saído às 21h24).
* O e-mail da empresa de alarme cita o horário de verão de 17/10 e o ajuste presencial marcado para quarta, 20/10.

---

## 2. O que aconteceu (horário oficial)

| Hora | Fato | Fonte |
| :--- | :--- | :--- |
| 17:40 | Marcos ameaça Clara por e-mail exigindo a escritura do terreno da Serra (dívidas vencem em 20/10) | PC |
| 19:05–19:31 | Lucas (irmão) pede dinheiro, discute e sai batendo o portão | DVR (`CAM 01`), alarme |
| 20:45–21:20 | Daniel Vasconcelos visita Clara, discute sobre chamar a polícia e vai embora | DVR (`CAM 01`), alarme |
| 21:28 | Clara envia e-mail a Daniel dizendo que trancou tudo e vai à delegacia de manhã | PC |
| 21:34 | Clara liga para 9812-4410 (Renata Moura, advogada) dizendo ter visto Marcos rondando a rua | Telefone fixo, Renata |
| 21:58 | Daniel passa sozinho no pedágio do km 46, sentido interior | INFOPOL (`DKR-4729`) |
| 22:00 | Hatch prata `JVM-8160` (alugado por Marcos) para na esquina de faróis apagados; homem vai para o beco | DVR (`CAM 01`), INFOPOL |
| 22:09 | Marcos força o portão dos fundos (`ZONA-03`) | DVR (`CAM 02`), alarme |
| 22:14 | Marcos quebra a janela de fora para dentro (`ZONA-02`), espalhando cacos no tapete interno, e corta a palma direita | DVR (`CAM 02`), alarme, janela, IML, perícia |
| 22:14–22:20 | Marcos ataca Clara (escoriações nos nós dos dedos, sangue AB− dela sob as unhas dele). Clara reage de frente com a estatueta de bronze | IML, estatueta, perícia |
| 22:16 | Lucas deixa recado de uma lan house no Centro | Telefone fixo |
| 22:20–22:24 | Em choque, Clara pega a escritura e a medida protetiva no cofre (deixa R$ 4 mil), estanca o corte do braço na toalha e foge pela frente | Cofre, lixeira, DVR (`CAM 01`), alarme |
| 07:31 (ter) | Sônia entra com a chave nº 2 | Alarme |
| 07:48 (ter) | Sônia liga para a polícia (após achar e rasgar seu vale de R$ 500 por cima da toalha) | B.O., lixeira |

---

## 3. Os envolvidos

* **Clara Nogueira (arquiteta, 38) — autora do golpe, em legítima defesa.** Tinha medida protetiva renovada em 15/10 e havia acabado de relatar à advogada que viu Marcos na rua. Reagiu ao ataque frontal dentro do próprio escritório e fugiu assustada com o ferimento no braço.
* **Marcos Tavares (ex-marido, 43) — invasor e morto.** Dívidas de R$ 185 mil venciam na quarta. Alugou o hatch prata em dinheiro, entrou pelo beco dos fundos, quebrou a janela de fora para dentro e agrediu Clara antes de ser atingido.
* **Daniel Vasconcelos (namorado, 36) — pista falsa forte.** Mente no primeiro depoimento por medo de ser incriminado. O pedágio às 21h58 (e a correção do alarme) mostra que ele já tinha saído antes da invasão.
* **Lucas Nogueira (irmão, 26) — pista falsa.** Tem dívida e discutiu com a irmã às 19h. O recado da lan house às 22h16 o descarta.
* **Renata Moura (advogada, 41) — testemunha-chave.** Confirma a medida protetiva e a ligação desesperada de Clara às 21h34.
* **Sônia Prado (diarista, 49) — segredo paralelo.** Levou 17 minutos entre entrar (7h31) e ligar para a polícia (7h48): procurou e rasgou o vale de R$ 500 por cima da toalha ensanguentada na lixeira de serviço.
* **Helena Duarte (vizinha, 67) — testemunha.** Ouviu vidro quebrando nos fundos da Casa 14 depois de tomar o remédio das 22h.

---

## 4. As ligações que invertem o caso

1. **Invasão real (não encenada):** quase todos os cacos de vidro estão do lado de **dentro** do escritório (vidro quebrado de fora para dentro), o portão dos fundos (`ZONA-03`) foi violado 5 minutos antes da janela, Marcos tem corte recente na palma direita e sangue **B+** dele ficou na moldura da janela. Além disso, o carro `JVM-8160` parado às 22h00 na esquina foi alugado em dinheiro por Marcos na Locadora Via Sul.
2. **Dinheiro e motivação:** a planilha do PC mostra o terreno da Serra em nome exclusivo de Clara e R$ 185 mil em dívidas de Marcos vencendo em 20/10; o e-mail das 17h40 ameaça ir buscar a escritura à força. Do cofre, só sumiu a pasta de documentos; os R$ 4 mil ficaram intactos.
3. **Confronto e legítima defesa:** o legista aponta golpe **frontal** (têmporo-frontal esquerda) enquanto Marcos avançava, escoriações nos nós dos dedos dele e pele com sangue **AB−** (tipo de Clara nas fichas da gaveta) sob as unhas de Marcos. A estatueta de bronze tem sangue **B+** de Marcos e digitais nítidas de Clara, sem tentativa de lavagem. Na lixeira de serviço, a toalha ensanguentada usada como curativo reforça o ferimento dela.
4. **Inocência de Daniel e Lucas:** corrigindo a hora do alarme (atrasado pelo horário de verão), Daniel saiu às 21h20 e passou no pedágio às 21h58; Lucas deixou recado da lan house às 22h16.

---

## 5. E-mails que chegam durante o caso

| E-mail | Chega depois de |
| :--- | :--- |
| B.O., depoimentos e protocolo da medida protetiva | Início |
| Exame do legista (IML) | Examinar o corpo |
| Tipagem e papiloscopia (janela e estatueta) | Examinar a janela e a estatueta |
| Retificação de Daniel | Consultar a placa `DKR-4729` |

---

## 6. As ferramentas

* **Linha do Tempo (Quadro `[Q]`):** os registros das provas entram com o horário da fonte, inclusive o do alarme. O jogo não avisa que há algo errado; corrigir é trabalho do jogador.
* **Quadro:** cards de pistas e envolvidos abrem o conteúdo completo, para comparar sem voltar à casa.
* **Telefone `[N]`:** e-mails, laudos e consulta de placas no INFOPOL (`DKR-4729` e `JVM-8160`).
* **Monitor de Câmeras / DVR:** permite alternar entre `CAM 01` (Rua/Portão) e `CAM 02` (Fundos/Quintal), avançar/retroceder o vídeo, pular entre detecções de movimento (`MOV`) e registrar os eventos relevantes na Linha do Tempo.
* **PC da casa:** sem post-it de cola; a placa comemorativa na parede do escritório marca "5 anos de portas abertas" em outubro de 2006. PIN `2001`.

---

## 7. Relatório conclusivo / Pedido ao juiz (0 a 10)

As opções que são provas só aparecem depois de coletadas.

| Campo | Resposta | Pontos |
| :--- | :--- | :--- |
| Autor do golpe fatal **(obrigatório)** | Clara Nogueira | 2 |
| Natureza real **(obrigatório)** | Legítima defesa após invasão domiciliar | 1 |
| Horário oficial da janela **(obrigatório)** | Segunda, 22h14 | 2 |
| Prova de invasão de Marcos **(obrigatório)** | Hatch `JVM-8160` alugado por Marcos ou cacos internos com sangue B+ | 1 |
| Confronto e reação de Clara | Golpe frontal + sangue AB− sob as unhas de Marcos, ou toalha na lixeira | 1 |
| Objeto usado no confronto | Estatueta de bronze da estante | 1 |
| Motivação da invasão | Dívidas vencendo e tentativa de tomar o terreno da Serra | 1 |
| Descarte de outro suspeito | Pedágio de Daniel às 21:58 ou recado de Lucas às 22:16 | 1 |

Com o relatório homologado, o formulário mostra o desfecho do caso.

---

## 8. Ato 2 (futuro)

Com o relatório homologado, Clara Nogueira se apresenta voluntariamente à 2ª DP acompanhada de Renata Moura, com o antebraço esquerdo enfaixado e a pasta da escritura e da medida protetiva.
