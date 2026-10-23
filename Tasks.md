# Tasks - Myriad Tales Web

Este arquivo serve como o roadmap ativo de desenvolvimento do projeto, contendo as tarefas planejadas, em andamento e concluídas para evolução da gameplay, sistemas e interfaces.

---

## 1. Backlog de Tarefas Planejadas

### [TASK-01] Janela de Configurações (`SettingsModal` / Dedicated Screen)
- [x] Implementar a tela dedicada de Configurações conectada ao botão `CFG` na barra superior e comutável com `Escape`.
- [x] Ocultar cenário de combate, monstros e HUD inferior durante a exibição de configurações, mantendo unicamente a barra superior e uma única janela unificada esticada até as bordas (`width: canvas.width - 48px`, `height: canvas.height - 94px`).
- [x] Implementar barra superior com 3 abas de navegação interna: `GRAPHICS`, `AUDIO` e `DEVTOOLS`.
- [x] Separar os conteúdos por aba:
  - **GRAPHICS:** Títulos em amarelo ouro `#fef08a` sem prefixos (`CAMERA ZOOM`, `FONT SCALE`, `CURSOR SCALE`), botões `-`, `+` e botão `RESET`.
  - **AUDIO:**
    - Master Audio: título em amarelo ouro `#fef08a` com botão de switch geral (`ON` / `OFF`).
    - Sound Effects: título em amarelo ouro `#fef08a` com botão de switch específico para sons de ataques e magias (`ON` / `OFF`).
  - **DEVTOOLS:** Botões compactos de troca de classe (`WARRIOR`, `MAGE`, `HUNTER`, `ROGUE`) com indicador `ACTIVE`.
- [x] Ocultar os botões de abas centrais do topo (`MAP` e `TOWN` / `COMBAT`) durante a exibição da tela `Settings`, mantendo o topo limpo e reservado apenas para o botão `CFG`.
- [x] **Clamping de Câmera e Bloqueio de Área Escura:** Câmera agora trava nos limites das bordas da arena (`1400x1400`), impedindo a visualização do espaço preto/vazio fora do mapa, com projeção de mouse recalculada (`cameraX`, `cameraY`) e `minCameraZoom` calibrado para 1.38.

---

### [TASK-02] NPCs e Interações no Hub da Cidade (Towns)
- [x] **Spawn Condicional de NPCs por Ato (`act1_stage1`, `act2_stage1`, `act3_stage1`):**
  - **Ato 1 (Oakhaven Town):** `Guardian` e `Shopkeeper`.
  - **Ato 2 (Port of Shadows):** `Guardian`, `Shopkeeper` e `Blacksmith` (Forja).
  - **Ato 3 (Iron Bastion):** `Guardian`, `Shopkeeper` e `Captain` (Mercenários / Pets).
- [x] **Renderização Integrada no Y-Sorting:** NPCs renderizados com ordenação por profundidade Y no motor, badge de nome dourado e subtítulo de função.
- [x] Todas as interações com NPCs abrem automaticamente a aba de inventário do jogador (lateral direita) e suas respectivas funções/interfaces são exibidas no centro da tela (painel central rúnico de 960x880).
- [x] **Sprites Oficiais dos NPCs (Pixel Art 32x32):** Desenhados e salvos em `public/textures/npcs/` com pré-carregamento no `GameEngine.ts`:
  - `blacksmith.png` (32x32): Blacksmith.
  - `shopkeeper.png` (32x32): Shopkeeper.
  - `guardian.png` (32x32): Guardian.
  - `captain.png` (32x32): Captain (Capitão dos Mercenários).
- [x] **Interação por Proximidade e Tecla [F] com Retrato Fixo no Centro Inferior:**
  - Clique de mouse no NPC removido. Ao se aproximar de qualquer NPC na cidade (raio 80px), aparece o texto limpo e compacto `[F] INTERACT` em dourado com sombra sobre a cabeça do jogador.
  - Pressionar a tecla `F` abre o balão de fala com retrato fixo no centro inferior da tela. Ao se afastar (> 110px), o diálogo se fecha automaticamente.
  - O botão de ação com nome direto (`SHOP`, `TASKS`, `FORGE`, `PETS`) fica alinhado no canto inferior direito para abrir as funções do NPC.
  - Clicar fora no chão ou pressionar `Escape` descarta o balão.
- [x] **UI de Diálogo e Retratos:** Utilizar os assets prontos e pré-carregados:
  - Balões de fala com `dialog_box_medium.png` e moldura de avatar `dialog_retrat.png`.
  - Retratos/Fotos dedicados em PNG para cada NPC salvos em `public/textures/npcs/portraits/` (`guardian.png`, `shopkeeper.png`, `blacksmith.png`, `captain.png`) para fácil substituição e personalização de arte.
  - Painéis centrais com divisores rúnicos e botões de ação contextuais.
- [x] **Mercador (Shopkeeper):** Sistema completo de compra de itens (poções de vida/mana e 4 equipamentos escalados por Ato), botão de restock por 25 Gold e sistema de venda arrastando itens da mochila para o modal do mercador.
- [x] **Guardian:** Painel central com diálogos de lore, introdução ao Ato e caixa de objetivos de expedição da zona atual.
- [ ] **Ferreiro / Forja (Blacksmith):** Modal central para melhorias de equipamentos, refino e fusão/corrupção de itens (*Taint Forge*).
- [ ] **Captain (Ajudantes / Pets):** NPC no hub da cidade responsável por apresentar, recrutar e gerenciar o ajudante ativo do jogador por Gold (ver `[TASK-09]`).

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

### [TASK-08] Escala Dinâmica do Cursor do Mouse (`+ CURSOR` / `- CURSOR`)
- [x] Adicionar controles para ajustar dinamicamente o tamanho do cursor pixel art (`cursor_triangle.png`):
  - Escala inicial padrão de 100% (ajustável de 75% a 200% em passos de 25%).
  - Geração dinâmica do cursor via offscreen Canvas com imagem Crisp Pixelated e hotspot `0, 0`.
  - Botões `+ CURSOR` e `- CURSOR` posicionados logo abaixo dos botões de escala de fonte na lateral direita, com badge de porcentagem (`CURSOR: X%`).
  - Áudio de clique `ui_click` integrado em ambos os botões.

---

### [TASK-09] Sistema de Ajudantes / Companheiros de Combate (Estilo Diablo 2)
- [ ] Implementar a mecânica de Ajudante Ativo (Companheiro/Pet) que acompanha o jogador na arena de combate.
- [ ] **Sem necessidade de equipamentos ou inventário próprio** (o ajudante escala automaticamente suas forças com o nível/status do jogador).
- [ ] **3 Tipos de Ajudantes Disponíveis:**
  1. **O Velho Guardião (Frontline & Sobrevivência):**
     - Um guerreiro humano idoso, veterano rabugento que vive reclamando das dores nas costas e do peso da armadura.
     - Combate corpo a corpo na linha de frente com espada/escudo enferrujado.
     - **Aura:** Concede aura passiva constante de aumento de Armadura e regeneração de vida (`+HP/s`) ao jogador.
     - Habilidade ativa de Provocação (*Taunt*): grita uma reclamação que puxa a atenção e atrai todos os monstros para si, aliviando o jogador.
  2. **O Cão Artilheiro (Dano à Distância & Utilidade):**
     - Um cachorro falante, simpático e tático, carregando uma torreta mecânica montada nas costas (*turret*).
     - Posiciona-se à meia distância atrás do herói descarregando disparos rápidos automáticos da torreta.
     - **Aura:** Concede aura passiva constante de velocidade de ataque e chance de acerto crítico ao jogador.
     - Habilidade de apoio: rajadas concentradas de tiros perfurantes com estilhaços contra grupos de monstros (sem knockback).
  3. **O Mago Anão (Suporte Elemental & Recursos):**
     - Um anão erudito, arrogante e sabichão que se gaba de saber todas as magias e teorias cósmicas do universo.
     - Orbita o jogador levitando ou com passos curtos conjurando feitiços arcanos.
     - **Aura:** Concede aura passiva constante de regeneração acelerada de Mana (`+MP/s`) ao jogador.
     - Habilidade de controle de grupo: pulso elemental com congelamento/choque que atordoa grupos de monstros.
- [ ] **Integração no Motor de Jogo:**
  - Renderização integrada no **Y-sorting** do [GameEngine.ts](file:///c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/GameEngine.ts) para sobreposição de profundidade perfeita com herói e monstros.
  - IA suave de perseguição/lealdade: segue o jogador, ataca o alvo mais próximo e teleporta suavemente para perto caso fique muito distante.
  - Contratação e troca de ajudante gerenciadas no NPC *Capitão dos Mercenários* no hub da cidade (`[TASK-02]`).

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
- [x] Correção do fluxo de Ascendências: o personagem agora nasce sem nenhuma ascendência ativa (`NONE`, array vazio), podendo desmarcar todas e escolhendo livremente as especializações ao atingir os marcos do jogo.
- [x] Zoom de câmera padrão ajustado para 500% (5.0x) e limite máximo aumentado para 500% com renderização nítida sem anti-aliasing blur.
- [x] Escala global de fontes com padrão de 120% (1.2x).
- [x] Tela de Configurações e Test Lab implementada como visualização própria de janela unificada (`activeView = 'settings'`), limpando totalmente a barra lateral direita do combate.
