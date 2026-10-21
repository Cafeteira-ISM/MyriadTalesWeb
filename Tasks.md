# Tasks - Myriad Tales Web

Este arquivo serve como o roadmap ativo de desenvolvimento do projeto, contendo as tarefas planejadas, em andamento e concluídas para evolução da gameplay, sistemas e interfaces.

---

## 1. Backlog de Tarefas Planejadas

### [TASK-01] Janela de Configurações (`SettingsModal`)
- [ ] Implementar a modal central de Configurações conectada ao botão `CFG` na barra superior.
- [ ] Adicionar controle de volume de áudio (efeitos sonoros e som master).
- [ ] Realocar os botões de desenvolvimento/debug (seleção de classe, botões de zoom, reset de nível e escala de fontes) que atualmente ficam na lateral direita da arena para dentro deste menu.

---

### [TASK-02] NPCs e Interações no Hub da Cidade (Towns)
- [ ] Spawnar entidades de NPCs na área segura das cidades (`act1_stage1`, `act2_stage1`, `act3_stage1`).
- [ ] Todas as interações com NPCs abrem automaticamente a aba de inventário do jogador (lateral direita) e suas respectivas funções/interfaces são exibidas no centro da tela (inicialmente apenas o Ferreiro e o Mercador).
- [ ] **UI de Diálogo e Retratos:** Utilizar os assets prontos e pré-carregados:
  - `dialog_box_small.png` (112x48) e `dialog_box_medium.png` (224x96) para balões e caixas de conversa/interação.
  - `dialog_retrat.png` (48x48) como moldura para o retrato/avatar dos NPCs.
- [ ] **Ferreiro / Forja (Blacksmith):** Modal central para melhorias de equipamentos, refino e fusão/corrupção de itens (*Taint Forge*).
- [ ] **Mercador (Shopkeeper):** Sistema de compra e venda de itens por Gold (equipamentos e consumíveis de vida/mana).
- [ ] **Mestre de Habilidades / Guardião:** Diálogos, lore e objetivos de progressão.

---

### [TASK-03] Sistema de Habilidades Ativas (Slots 1, 2, 3 e 4)
- [ ] Ativar a mecânica de conjuração de magias/golpes ativos via teclado (`1`, `2`, `3`, `4`).
- [ ] Consumo de mana e tempos de recarga (cooldowns) com overlay visual de cooldown nos botões da hotbar.
- [ ] **Janela Dedicada de Habilidades (Spellbook / Skill Tree):**
  - Implementar uma janela específica para visualização, aprendizado e alocação de habilidades em seus respectivos slots (semelhante aos outros sistemas como Passivas e Inventário).
  - Adicionar um botão dedicado no Utility Hub (canto inferior direito) com atalho de teclado para abrir/fechar esta janela.
  - Criar um sprite placeholder (`skills.png` em 32x64) com estados normal e hover para posterior substituição pela arte final.
- [ ] **Detalhamento e Mecânica das Skills por Arquétipo:**
  - **Warrior:**
    - *Skill 1 (Whirlwind):* Giro contínuo com espada causando dano físico em área aos inimigos ao redor.
    - *Skill 2 (Ground Slam):* Golpe no chão com impacto em cone à frente, causando dano pesado e atordoando inimigos brevemente.
    - *Skill 3 (War Cry):* Rugido que concede bônus temporário de armadura e aumento de dano físico.
    - *Skill 4 (Iron Fortress):* Postura defensiva que bloqueia porcentagem de dano recebido e regenera vida.
  - **Mage:**
    - *Skill 1 (Frost Nova):* Explosão gélida radial que congela/retarda inimigos próximos e causa dano de gelo.
    - *Skill 2 (Chain Lightning):* Descarga elétrica que salta entre até 4 alvos causando dano de raio e choque.
    - *Skill 3 (Arcane Shield):* Escudo mágico temporário que absorve dano usando mana antes de consumir a vida.
    - *Skill 4 (Meteor):* Invoca um meteoro de fogo na posição alvo causando dano massivo de área após pequeno atraso.
  - **Hunter:**
    - *Skill 1 (Multi-Shot):* Disparo em leque de 5 flechas atingindo múltiplos inimigos à distância.
    - *Skill 2 (Rain of Arrows):* Chuva contínua de projéteis em uma área selecionada causando dano por segundo.
    - *Skill 3 (Explosive Trap):* Coloca armadilha no chão que detona quando monstros se aproximam, causando dano de fogo.
    - *Skill 4 (Eagle Eye):* Buff de concentração que aumenta drasticamente a chance de acerto crítico e velocidade de ataque.
  - **Rogue:**
    - *Skill 1 (Shadow Step):* Teletransporte instantâneo atrás do monstro alvo desferindo um golpe crítico imediato.
    - *Skill 2 (Poison Dagger):* Ataque rápido que envenena o alvo, causando dano de caos contínuo por tempo.
    - *Skill 3 (Smoke Screen):* Cortina de fumaça que cega inimigos e concede 100% de esquiva temporária.
    - *Skill 4 (Blade Flurry):* Sequência frenética de estocadas rápidas em alta velocidade contra o alvo.

---

### [TASK-04] Sistema de Persistência e Salvamento Automático (LocalStorage)
- [ ] Criar gerenciador singleton `SaveManager`.
- [ ] Serialização do progresso do jogador:
  - Classe ativa, nível, pontos de experiência acumulados e Gold.
  - Equipamentos equipados (11 slots do paperdoll) e mochila (20 slots do inventário).
  - Nós alocados na Árvore de Constelações (pontos gastos e disponíveis).
  - Ascendências ativas selecionadas (até 2 especializações).
  - Zonas e chefes derrotados no Mapa Mundi (`clearedWaypoints`).
- [ ] Auto-save periódico e salvamento automático ao trocar de tela ou fechar a aba.

---

### [TASK-05] Sistema de Favoritar / Bloquear Itens (`star_favorite.png`)
- [ ] Carregar a textura `public/textures/ui/star_favorite.png` (16x32 com frames 16x16: normal no topo, hover na base).
- [ ] Adicionar atributo `isLocked?: boolean` ou `isFavorite?: boolean` no modelo de itens (`EquipmentItem`).
- [ ] Permitir favoritar/bloquear itens via menu de contexto do clique direito (`Favorite / Lock`) ou clique com tecla modificadora (ex: `Alt + Clique`).
- [ ] Exibir a estrelinha dourada sobreposta no canto superior do slot no inventário.
- [ ] Travar ações destrutivas para itens favoritados (impedir de descartar na lixeira, vender no mercador ou sacrificar na forja sem desfavoritar antes).

---

### [TASK-06] Drop Visual de Moedas de Ouro no Chão (`gold_coin.png`)
- [ ] Utilizar o spritesheet `public/textures/environment/gold_coin.png` (64x16 px, 4 frames de 16x16).
- [ ] Criar entidade/pool leve para moedas caídas no chão ao eliminar monstros ou abrir baús:
  - Animação de rotação contínua (loop nos 4 frames).
  - Pequeno arco de salto/física balística leve ao ser dropada.
  - Atração magnética suave em direção ao herói quando o jogador se aproxima (ou coleta automática ao passar por cima).
  - Som de `coin` ao coletar e acréscimo dinâmico no contador de Gold com número flutuante `+X Gold`.

---

### [TASK-07] Tela de Carregamento nas Transições de Área (`LoadingScreen`)
- [x] Protótipo visual validado na sandbox (`tests/loading-sandbox.html` e `tests/sandboxLoading.ts`).
- [x] Conectado o sistema de carregamento ao `travelToZone()` no motor principal (`GameEngine.ts`):
  - Duração calibrada em 2.5s com fade-in e fade-out suaves.
  - Fundo escuro estático (`#190100`) pronto para receber artes de fundo estáticas por Ato (`public/textures/ui/loading/loading_bg_act1.png`).
  - Título `MYRIAD TALES` no topo superior.
  - Dicas dinâmicas de combate/lore sem acentos no centro da tela.
  - Barra de progresso inferior centralizada (`y = 994`), preparada para a moldura/borda artística (`public/textures/ui/loading/loading_bar_frame.png`).
  - Animação de rotação do `loading_icon.png` (48x48 px) alinhada no canto inferior direito.

---

## 2. Tarefas Concluídas Recentemente

- [x] Resolução nativa Full HD (1920x1080) com renderizador culling e câmera perfeitamente ancorada no herói.
- [x] Zoom dinâmico via scroll do mouse e botões (+ / -) variando de 50% a 200%.
- [x] Escala global dinâmica de fontes tipográficas (`+ FONT` / `- FONT`).
- [x] Spritesheets com escala dinâmica adaptados para 200% sem distorção ou corte de frames.
- [x] Animações completas de Ataque dinâmico (Attack01, Attack02, Attack03), Dano sofrido (Hurt) e Morte (Death) com imunidade e filtro contra hits infinitos.
- [x] Separação modular da janela direita em Painel de Equipamentos (superior) e Mochila Satchel (inferior), desobstruindo o centro para futuras interações de NPCs.
- [x] Contador de Gold reposicionado ao lado do nome da área na barra superior.
- [x] Botão de configurações estilizado (`CFG`) adicionado na barra superior com suporte a spritesheet 32x64 (normal e hover).
- [x] Fatiamento com estados normais e iluminados (hover/ativo) para todos os botões do Utility Hub (`AUTO [0]`, `TREE [P]`, `ASC [K]`, `BAG [I]`) e remoção da borda vermelha.
- [x] Padronização global de áudio de clique (`ui_click`) em todos os botões interativos do jogo.
- [x] Travamento de progressão estrita entre Atos (Cidades e primeiros mapas dos Atos 2 e 3 liberados apenas após a derrota do respectivo Boss).
- [x] Renderização por Profundidade Y-Sorting (Anti-Allocation) para Herói e Monstros, eliminando falhas visuais de sobreposição em tempo real.
