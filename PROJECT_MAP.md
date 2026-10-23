├── Tasks.md                   # Roadmap ativo de tarefas planejadas e concluidas
├── PROJECT_MAP.md             # Documentacao de arquitetura e historico
└── src/
    ├── main.ts                    # Entry point initializing GameEngine
    ├── GameEngine.ts              # Main loop, UI, combat, render, inputs
    ├── ItemGenerator.ts           # Procedural item generation, affixes, rarities
    ├── ObjectPool.ts              # Object pooling for damage numbers and monsters
    └── PassiveTree.ts             # Passive tree logic and constellation engine
│
└── tests/                         # Sandboxes and prototypes
    ├── loading-sandbox.html       # Loading screen prototype sandbox HTML
    ├── sandboxLoading.ts          # Prototype loading screen logic and state machine
    ├── worldmap-sandbox.html      # World map sandbox HTML
    ├── sandboxWorldMap.ts         # Prototype world map navigation script
    ├── tree-sandbox.html          # Passive tree sandbox HTML
    ├── SandboxPassiveTree.ts      # Prototype constellation tree logic
    ├── sandboxTree.ts             # Sandbox navigation script
    ├── studio.html                # UI slice viewer and inspector HTML
    ├── studio.ts                  # Slice inspection logic
    ├── counter.ts                 # Archived Vite boilerplate
    └── style.css                  # Archived test stylesheet`

---

## 3. Subsistemas Implementados e Estado Atual

### A. Barra Superior e NavegaÃ§Ã£o (`GameEngine.ts`)
* **Visual:** Barra Ornate Dark Red persistente no topo da tela em todas as visÃµes.
* **Abas Centrais:**
  1. `COMBAT` (`activeView = 'game'`) - Retorna Ã  arena de combate em tempo real.
  2. `ASCENDANCY` (`activeView = 'ascendancy'`) - Menu de seleÃ§Ã£o de atÃ© 2 subclasses ativas simultÃ¢neas.
  *(A aba duplicada `PASSIVES` foi removida da barra superior para manter a interface limpa, sendo acessÃ­vel com exclusividade pelo botÃ£o `TREE` na hotbar inferior ou atalho `P`)*
* **HUD do Jogador:**
  - Painel de Vitals no canto superior esquerdo com barras arredondadas de HP e MP (3-slice).
  - Indicador de Classe + AscensÃµes ativas logo abaixo da barra de Mana.

### B. Controles e Movimentacao do Jogador (`GameEngine.ts`)
* **Movimentacao Hibrida (Teclado ou Mouse):**
  - **Teclado:** `W`, `A`, `S`, `D` ou Setas do teclado para movimentacao direta.
  - **Mouse (Click-to-Move / Hold-to-Walk com Isolamento de Chao):** Clique com botao esquerdo estritamente no chao da arena define o ponto de destino (ponto amarelo `rgba(250, 204, 21)` com fade suave). Cliques originados em mapas mundi, barras de topo, painel de vitals ou botoes de UI nunca ativam movimento nem vazam para a arena (`isGroundClickStarted`). Ao viajar via mapa mundi (`travelToZone`), qualquer destino de clique pendente e imediatamente limpo. Clicar sobre um monstro prioriza o ataque.
* **Combat & Survival Hub (Canto Inferior Esquerdo):**
  - **Fileira Superior (PoÃ§Ãµes de SobrevivÃªncia):**
    - `Q`: Consome **PoÃ§Ã£o de Vida** (`LIFE / HP`).
    - `E`: Consome **PoÃ§Ã£o de Mana** (`MANA / MP`).
  - **Fileira Inferior (Magias de Classe):**
    - `1`, `2`, `3`, `4`: 4 slots de habilidades ativas em linha com indicaÃ§Ã£o visual de socket.
* **Utility Hub (Canto Inferior Direito):**
  - `0`: Alterna **Combate AutomÃ¡tico** (`AUTO`) com feedback visual ligado/desligado.
  - `P`: Alterna para a **Ãrvore de Passivas** (`TREE`).
  - `I`: Abre e fecha o **InventÃ¡rio / Equipamentos** (`BAG`).

### C. Sistema de Classes e AscendÃ¢ncias
* **4 Classes Base:** Warrior, Mage, Hunter, Rogue.
* **12 AscendÃ¢ncias (3 por classe):**
  - **Warrior:** Vanguard, Berserker, Juggernaut.
  - **Mage:** Pyromancer, Cryomancer, Stormcaller.
  - **Hunter:** Deadeye, Beastmaster, Trapper.
  - **Rogue:** Assassin, Trickster, Bloodweaver.
* **Regra de SeleÃ§Ã£o:** O jogador inicia a jornada com **0 AscendÃ¢ncias ativas** (`selectedAscendancyIds = []`, exibindo estritamente o nome limpo da classe no HUD como `WARRIOR`, sem sufixos `NONE`, e omitindo a linha no painel de atributos), podendo escolher e desmarcar livremente **atÃ© 2 AscendÃ¢ncias simultaneamente de qualquer classe** (ex: Berserker + Trickster). Ao resetar o personagem, as ascendências são limpas de volta para 0.
* **Pasta de Assets Dedicada para Icones de Ascendancia:**
  - Localizacao: `public/textures/ascendancy/`
  - Sprites com nomes padronizados (32x32) prontos para substituicao por pixel art final:
    - `vanguard.png` (Warrior)
    - `berserker.png` (Warrior)
    - `juggernaut.png` (Warrior)
    - `pyromancer.png` (Mage)
    - `cryomancer.png` (Mage)
    - `stormcaller.png` (Mage)
    - `deadeye.png` (Hunter)
    - `beastmaster.png` (Hunter)
    - `trapper.png` (Hunter)
    - `assassin.png` (Rogue)
    - `trickster.png` (Rogue)
    - `bloodweaver.png` (Rogue)

### D. InventÃ¡rio e Equipamentos (Paperdoll)
* **Slots de Equipamento (11 slots ativos):**
  - `HELM` (Elmo)
  - `AMULET` (Amuleto)
  - `WEAPON` (Arma)
  - `CHEST` (Peitoral)
  - `SHIELD` (Escudo/Offhand)
  - `GLOVES` (Luvas)
  - `BELT` (Cinto)
  - `RING 1` (Anel 1)
  - `RING 2` (Anel 2)
  - `LEGS` (CalÃ§as)
  - `BOOTS` (Botas)
* **Painel de Atributos do Personagem (Character Vitals):** Esticado verticalmente e alargado (`400x880px`). Exibe simultaneamente todas as categorias de stats (Overview, Offense e Defense) com divisores ornamentais e codificacao de cor por afinidade elementar, acomodando confortavelmente nomes longos de ascendencias duplas (ex: `JUGGERNAUT / BLOODWEAVER`) sem vazar bordas.
* **Mochila (Backpack):** Exatamente 20 slots exibidos e alocados (5x4). O personagem agora inicia com o inventario e equipamentos totalmente limpos (itens de teste mock no `init()` foram removidos). Painel de equipamentos e satchel reposicionado na extremidade direita do canvas 1920x1080 (`x: 1300` a `1895`). Botao "Sort Bag" compacto (largura de 2 slots, alinhado a direita da grade). Slot de lixeira ("X") alinhado a esquerda da grade da mochila sob a coluna 1: itens soltos sobre ele sao destruidos permanentemente. Corrigido bug de "itens fantasmas" ao reorganizar com Sort Bag: alocacao agora e estritamente delimitada a 20 slots sem indices residuais.
* **InteraÃ§Ãµes:**
  - Drag & Drop completo da mochila para qualquer slot vÃ¡lido de equipamento (incluindo slots `RING 1` e `RING 2`).
  - Clique com botÃ£o direito abre menu de contexto (`Equip`, `Use`, `Unequip`, `Drop`).
  - BotÃ£o de ordenar mochila (`SORT BAG`).
  - Forja Corrompida (`TAINT FORGE`) para sacrificar itens Ãnicos e conceder poderes corrompidos a itens Raros.
* **RecÃ¡lculo de Atributos:** Todos os afixos e implÃ­citos de itens equipados afetam imediatamente a vida mÃ¡xima, mana mÃ¡xima, velocidade e dano.

---

## 4. Registro de DecisÃµes e HistÃ³rico Recente

1. **ReestruturaÃ§Ã£o de Texturas:**
   - RemoÃ§Ã£o de pastas genÃ©ricas e criaÃ§Ã£o de subpastas claras em `public/textures/equipments/` com arquivos individuais numerados (ex: `armor_brigandine_1.png`).
   - EliminaÃ§Ã£o da dependÃªncia de spritesheets de 16x16 para equipamentos; todos os 264 itens em `items.json` apontam para arquivos PNG dedicados.
2. **RemoÃ§Ã£o de RedundÃ¢ncia da UI:**
   - Removido o botÃ£o duplicado de `INVENTORY` da barra superior, mantendo os 3 botÃµes principais centralizados e o acesso ao inventÃ¡rio via tecla `I` ou botÃ£o `BAG` na hotbar.
3. **Suporte a 2 AnÃ©is:**
   - InclusÃ£o dos slots `ring1` e `ring2` no estado do jogador, no paperdoll e na lÃ³gica de equipar via menu de contexto e drag & drop.
4. **Refinamentos de UI/UX e InformaÃ§Ãµes de Personagem:**
   - **Tooltip com Altura DinÃ¢mica:** A janela de detalhes do item agora calcula a altura exata com base na quantidade de afixos e possui clamping automÃ¡tico para nÃ£o vazar a tela.
   - **Abas no Painel Character Vitals:** O painel esquerdo do inventÃ¡rio agora possui 3 abas navegÃ¡veis (`OVERVIEW`, `OFFENSE`, `DEFENSE`), organizando dezenas de status do personagem.
   - **Marcador de Raridade em TriÃ¢ngulo:** SubstituiÃ§Ã£o da linha inferior dos slots por um triÃ¢ngulo sutil no canto superior direito do slot (Normal, Magic, Rare, Unique).
   - **Limpeza Visual na Ascendancy:** Removidos os retÃ¢ngulos de traÃ§ado (`strokeRect`) azul e laranja das cartas de ascensÃ£o, mantendo o visual ornamental limpo e integrado.
5. **NavegaÃ§Ã£o Contextual no InventÃ¡rio:**
   - Enquanto o InventÃ¡rio estiver aberto (`activeView === 'inventory'`), os botÃµes `PASSIVES` e `ASCENDANCY` da barra superior sÃ£o ocultados e seus cliques desativados, mantendo apenas `COMBAT` para fechar e retornar Ã  arena de combate de forma limpa.
6. **Motor de Atributos em Tempo Real (`recalculateStats`):**
   - Todos os atributos de combate, regeneraÃ§Ã£o e defesa (dano mÃ­nimo/mÃ¡ximo, % fÃ­sico, % elemental, velocidade de ataque, chance crÃ­tica, armadura total, mitigaÃ§Ã£o fÃ­sica, bloqueio e resistÃªncias a fogo/frio/raio/caos) sÃ£o recalculados em tempo real na hora exata em que qualquer equipamento Ã© colocado ou retirado (seja via Drag & Drop ou Menu de Contexto).
   - As 3 abas de `Character Vitals` (`OVERVIEW`, `OFFENSE`, `DEFENSE`) refletem instantaneamente esses valores dinÃ¢micos.
7. **EspecializaÃ§Ã£o Individual de Danos Elementais:**
   - RemoÃ§Ã£o do aglomerado genÃ©rico `INC ELE DMG`.
   - Agora a aba `OFFENSE` e o motor de cÃ¡lculo separam individualmente: `INC PHYSICAL` (branco/prata), `INC FIRE` (vermelho), `INC COLD` (azul celeste), `INC LIGHTNING` (amarelo) e `INC CHAOS` (roxo).
   - Afixos de Fogo sÃ³ aumentam Fogo, de Gelo sÃ³ aumentam Gelo, e assim por diante, permitindo que o jogador construa e visualize builds elementais altamente focadas.
8. **Fix de Limite de Mana e RegeneraÃ§Ã£o Ativa:**
   - Adicionado clamping estrito `this.player.mana = Math.min(this.player.mana, this.player.maxMana)` no `recalculateStats()` para impedir que a mana atual ultrapasse a mana mÃ¡xima ao trocar ou retirar equipamentos ou classes.
   - Implementada regeneraÃ§Ã£o contÃ­nua de vida (`lifeRegen * dt`) e mana (`manaRegen * dt`) no loop de atualizaÃ§Ã£o com limite superior em `maxHp` e `maxMana`.
9. **EliminaÃ§Ã£o da Aba Redundante PASSIVES do Header Superior:**
   - Removida a aba `PASSIVES` da barra superior (`drawTopHeader` e manipuladores de clique).
   - O acesso Ã  Ãrvore de Passivas fica concentrado exclusivamente na hotbar inferior atravÃ©s do botÃ£o `TREE` ou pela tecla de atalho `P`.
   - A barra superior agora exibe de forma centralizada e harmÃ´nica apenas `COMBAT` e `ASCENDANCY` na visÃ£o normal, e somente `COMBAT` quando o inventÃ¡rio estÃ¡ aberto.
10. **Novo Layout ErgonÃ´mico de Combate (HUD Inferior Descentralizado):**
   - **Combat & Survival Hub (Canto Inferior Esquerdo):**
     - Linha de cima: PoÃ§Ãµes com atalhos `Q` (Life) e `E` (Mana).
     - Linha de baixo: 4 slots de magias de classe organizados em linha com atalhos `1`, `2`, `3` e `4`.
   - **Utility Hub (Canto Inferior Direito):**
     - Ãcones de utilidade agrupados Ã  direita: `0` (Auto-Combat), `P` (Ãrvore de Passivas) e `I` (InventÃ¡rio / Mochila).
   - Ãrea central de combate totalmente desimpedida.
11. **Sandbox e ProtÃ³tipo da Nova Ãrvore de Passivas (`tree-sandbox.html`):**
   - CriaÃ§Ã£o de ambiente dedicado de testes isolado para lapidaÃ§Ã£o da Passive Tree.
   - Recursos prototipados:
     - Feixes de energia dourada e incandescente para caminhos alocados.
     - Linhas pontilhadas com pulso ciano para caminhos disponÃ­veis.
     - NÃ³s ornamentados com aros e raios diferenciados (Keystones com pontas cÃ³smicas, Notables octogonais e Minors estelares).
     - Zoom suave com roda do mouse (`wheel`) em direÃ§Ã£o ao cursor do mouse e panning arrastÃ¡vel com o botÃ£o esquerdo.
     - AlocaÃ§Ã£o com botÃ£o esquerdo e reembolso (`refund`) com botÃ£o direito.
     - Card de detalhes em 9-slice dinÃ¢mico mostrando descriÃ§Ã£o completa, afixos e status de conexÃ£o.
     - Barra Superior Persistente oficial integrada com abas `COMBAT` e `ASCENDANCY`, contador de Ouro e nÃ­vel/tier.
     - BotÃ£o `BACK` removido por redundÃ¢ncia (clicar na aba `COMBAT` do cabeÃ§alho jÃ¡ retorna Ã  arena).
     - BotÃ£o `RESET POINTS` em 9-slice posicionado no topo direito do sub-painel de passivas, mantendo alinhamento e consistÃªncia com a interface do jogo.
     - **EstÃ©tica Fiel em Pixel Art AutÃªntico (Baseada em ReferÃªncia de CÃ©u Noturno):**
       - Fundo azul meia-noite (`#162b50`) com poeira estelar de pixels e constelaÃ§Ãµes distantes desenhadas com linhas sutis.
       - Linhas de conexÃ£o estilo constelaÃ§Ã£o estelar em tons pastÃ©is de azul celeste e feixes dourados ao alocar.
        - Sprites em Pixel Art dedicados e nitidos em `public/textures/passivetree/` (baseados na referencia visual de insignias de losango dourado e estrela de 8 pontas com fundo carmesim):
          - `node_origin.png` (34x34): Brasao do nexo celestial central em losango com nucleo solar dourado.
          - `node_minor.png` (18x18): Losango dourado com runa arcana central sobre fundo carmesim escuro.
          - `node_notable.png` (28x28): Losango maior com borda dupla dourada e lamina de poder central.
          - `node_keystone.png` (42x42): Moldura soberana estelar de 8 pontas douradas (octagrama) com interior carmesim.
          - **Variacoes de Keystones com Emblemas Tematicos Proprios:**
            - `keystone_titan.png`: Torre/escudo com coracao vital escarlate (Heart of the Titan).
            - `keystone_flame.png`: Fenix solar e chamas ascendentes (Avatar of Flame).
            - `keystone_storm.png`: Relampago arcano cortante com centelhas celestes (Stormcaller Apex).
            - `keystone_acrobatics.png`: Laminas cruzadas ageis com silhueta de vento e esquiva (Acrobatics).
            - `keystone_blood.png`: Gota/frasco de sangue sacrificial com brilho rubro (Blood Magic / Vital Sacrifice).
            - `keystone_void.png`: Olho mistico do vazio e singularidade eterea violeta (Chaos Inoculation / Void Nexus).
            - `keystone_aegis.png`: Escudo celestial dourado com cruz sagrada radiante (Divine Aegis / Glancing Blows).
            - `keystone_frost.png`: Cristal de gelo / floco glacial hexagonal em ciano gelado (Absolute Zero / Ice Bite).
            - `keystone_arcane.png`: Diamante runico com orbe espiritual pulsante (Eldritch Battery / Arcane Surge).
            - `keystone_archer.png`: Arco curvado dourado com flecha perfurante luminosa (Point Blank / Deadeye).
            - `keystone_venom.png`: Presas venenosas de serpente gotejando acido toxico (Toxic Catalyst / Noxious Strike).
            - `keystone_war.png`: Machados de guerra duplos cruzados com laminas de sangue (Resolute Technique / Cleave).
            - `keystone_eclipse.png`: Eclipse solar total com coroa dourada flamejante (Solar Corona / Umbral Nova).
            - `keystone_chrono.png`: Ampulheta astral com fluxo temporal ciano brilhante (Temporal Distortion / Sands of Time).
            - `keystone_reaper.png`: Foice nefasta com gume espectral de almas verde esmeralda (Soul Reaper / Dread Harvesting).
            - `keystone_hammer.png`: Martelo de guerra titânico envolvido em raios trovejantes (Thor's Wrath / Seismic Slam).
            - `keystone_dragon.png`: Silhueta do dragão carmesim ancestral com olho âmbar (Draconic Might / Dragon's Breath).
            - `keystone_leviathan.png`: Vórtice abissal de maré com pérola oceânica (Leviathan's Call / Deep Tidal Maw).
            - `keystone_prism.png`: Prisma cristalino sagrado refratando luz estelar pura (Prismatic Ward / Spectrum Aegis).
            - `keystone_phantom.png`: Adaga estilete espectral furtiva com cabo rúnico (Phantom Assassin / Nightshade).
        - Remocao de labels de texto flutuantes no canvas (como 'ORIGIN' e nomes dos nos) para uma visualizacao limpa de constelacao; os detalhes agora aparecem exclusivamente no card de tooltip ornate no topo direito ao passar o mouse.
        - Remocao completa de imagens pesadas de pintura digital HD para preservar a identidade retro 2D.
      - **Mapa Astral com Constelacoes Autonomas e Desconectadas (Estilo Devoção/Ceu Real):**
        - Eliminado qualquer nexo central ou ponte unindo as constelacoes. As constelacoes agora flutuam livremente pelo ceu como no cosmos real.
        - As linhas de conexao estelar existem **exclusivamente no interior de cada figura estelar**, ligando os nos ate a Keystone soberana.
        - Cada constelacao possui uma **Estrela de Entrada (`isEntry: true`)** que pode ser iluminada a qualquer momento com pontos de passiva disponiveis, dando total liberdade de escolha.
        - Regra de alocacao e estorno (BFS) por constelacao: o jogador pode reembolsar estrelas desde que nao isole outras estrelas ativas daquela mesma constelacao.
        - Tooltip card no topo direito agora exibe o nome da constelacao e identifica a estrela de entrada (ex: `THE COLOSSUS • ENTRY STAR`).
        - As 6 Constelacoes Independentes implementadas:
          1. **The Colossus (Oeste):** Silhueta de escudo e martelo de titan. Keystones: `Heart of the Titan` (`keystone_titan`) e `Thor's Wrath` (`keystone_hammer`).
          2. **The Solar Phoenix (Noroeste):** Asas estelares de fogo solar. Keystones: `Avatar of Flame` (`keystone_flame`) e `Solar Corona` (`keystone_eclipse`).
          3. **The Storm Falcon (Nordeste):** Ave de rapina das tempestades eletricas. Keystones: `Stormcaller Apex` (`keystone_storm`) e `Eldritch Battery` (`keystone_arcane`).
          4. **The Phantom Archer (Leste):** Arco recurvo com flecha perfurante. Keystones: `Point Blank` (`keystone_archer`) e `Acrobatics` (`keystone_acrobatics`).
          5. **The Night Serpent (Sudeste):** Serpente espiral peconhenta do vazio. Keystones: `Toxic Catalyst` (`keystone_venom`) e `Chaos Inoculation` (`keystone_void`).
          6. **The Blood Reaper (Sudoeste):** Foice nefasta e rito sacrificial de sangue. Keystones: `Blood Magic` (`keystone_blood`) e `Soul Reaper` (`keystone_reaper`).
        - **14 Constelacoes Decorativas Estelares no Fundo Cosmico:** Expansao de 4 para 14 figuras astrais ao redor do firmamento (Ursa Major, Cassiopeia, Orion, Cygnus Cross, Pegasus Diamond, Corona Borealis, Crux Australis, Ophiuchus Serpent, Draco, Lyra Harp, Canis Major, Scorpius Stinger, Taurus Horns e Triangulo Central) com efeito sutil de twinkle (cintilacao suave) em seus vertices.
        - Pontos disponiveis no sandbox aumentados para 25 com zoom dinamico expandido (0.35x a 2.2x) para visualizacao panoramica total.
      - **Integracao Completa no Jogo Principal (`src/PassiveTree.ts` & `src/GameEngine.ts`):**
        - O motor de constelacoes celestes foi completamente integrado ao `PassiveTree.ts` e conectado ao ciclo principal do `GameEngine.ts`.
        - Alocacao com botao esquerdo e estorno (reembolso com validacao BFS) com botao direito direto na visualizacao de arvore do jogo (`activeView === 'tree'`).
        - Botao `RESET POINTS` totalmente funcional para redefinir todas as estrelas alocadas e restaurar os pontos.
        - Zoom dinamico e suave com mouse wheel focalizado na posicao do cursor (`0.35x` ate `2.2x`).
        - Tooltip card agora acompanha dinamicamente a posicao do cursor do mouse (com clamping automatico nas bordas da tela) em vez de ficar fixo no canto da tela.
        - Quando a arvore esta aberta (`activeView === 'tree'`), a barra superior exibe exclusivamente o botao `TOWN` (ou `COMBAT`) centralizado para retornar ao jogo, ocultando os botoes `MAP` e `ASCENDANCY`.
        - O calculo de combate em `recalculateStats()` absorve 100% dos atributos passivos alocados (vida, mana, armadura, dano fisico, dano de fogo, raio, gelo, caos, velocidade de ataque, esquiva, chance de bloqueio e modificadores unicos de Keystones como Blood Magic, Avatar of Flame e Chaos Inoculation).
12. **Organizacao do Painel de Inventario (Satchel):**
    - Removido o botao de `TAINT FORGE` do inventario para simplificar a mochila e deixar a tela limpa.
    - O conceito de corrupcao/fusao sacrificial de itens raros com unicos fica arquivado e guardado para ser integrado futuramente em um NPC dedicado de Forja / Ferreiro no hub da cidade.
    - Botao `SORT BAG` agora fica perfeitamente alinhado e centralizado abaixo do grid de 20 slots da mochila.
13. **Sistema de World Map e Zonas de Jogo (`src/WorldMapEngine.ts` & `src/GameEngine.ts`):**
    - **Visual e Pergaminho:** Pergaminho widescreen estilo 16-bit com textura envelhecida e queimada (`act1_parchment_bg.png`), linhas de rota conectando waypoints (estritamente sepia escuro `#4a3b2a` para caminhos inativos/bloqueados; a trilha so se torna dourada/amarela `#BA8E23` se o mapa de origem tiver sido concluido/vencido pelo jogador (`cleared`)).
    - **Navegacao e Topologias de Atos (Atos 1, 2 e 3):**
      - **Ato 1 (The Forsaken Valley):** Curva suave em 'S' partindo do sudoeste (Oakhaven Town) ao nordeste (The Forsaken Keep).
      - **Ato 2 (The Sunken Catacombs):** Rota sinuosa descendente por pantanos e deltas ate as catacumbas submersas (Drowned Bastion).
      - **Ato 3 (The Crimson Peaks):** Escalada montanhosa íngreme em zigue-zague culminando na caldeira vulcânica (Dreadspire Citadel).
      - Setas `<` e `>` no topo do mapa para alternar entre os atos.
    - **Sprites e Dimensoes Exatas:**
      - `waypoint_town.png` (16x16 px) para cidades.
      - `waypoint_map.png` (8x8 px) para estagios comuns.
      - `waypoint_boss.png` (32x32 px) para chefes de ato.
      - Sem aneis procedurais ou raios de fallback, renderizacao direta de sprites.
    - **Integracao com o Ciclo Principal (`GameEngine.ts`):**
      - Jogador nasce por padrao em **Oakhaven Town** (zona segura, status `unlocked`, sem spawn de monstros).
      - Como nenhum mapa foi concluido ainda (`cleared`), todas as trilhas entre mapas ficam apagadas em sepia escuro (`#4a3b2a`).
      - **Cores dos Nomes dos Waypoints:**
        - **Vermelho (`#ef4444`):** Waypoint bloqueado/indisponivel (`locked`).
        - **Laranja (`#f97316`):** Waypoint ja adquirido/concluido ou cidade inicial (`cleared` / atual).
        - **Verde (`#22c55e`):** Waypoint liberado e disponivel para viajar (`unlocked`).
      - Aba `MAP` na barra superior central (ou tecla de atalho `M`) alterna para o mapa mundi.
      - Ao clicar em um waypoint liberado no mapa, o jogador e teleportado via `travelToZone(wp.id)` e retorna automaticamente para a tela de jogo.
      - A aba superior se adapta dinamicamente (`TOWN` em cidades e `COMBAT` em areas de combate).
      - O banner superior agora exibe o nome da zona atual e seu status/nivel (ex: `OAKHAVEN TOWN • SAFE ZONE` ou `DARKWOOD FOREST • AREA LVL 3`).
14. **Migracao de Resolucao para 1920x1080 (Full HD Nativo):**
    - Canvas real configurado para **`1920 x 1080`** com `max-width: 100vw; max-height: 100vh`.
    - Barra superior persistente e abas de navegacao (`TOWN/COMBAT`, `MAP`, `ASCENDANCY`) centralizadas dinamicamente via `midX = Math.floor(canvas.width / 2)`.
    - Sistema de cliques do mouse no header atualizado para acompanhar a nova posicao centralizada.
    - Grid de tiles de masmorra e limites de movimentacao do heroi adaptados para cobrir toda a amplitude do Full HD.
    - Fonte tipográfica atualizada para `Daydream.otf` (Daydream) com desenho retrô pixel art charmoso e expressivo.
    - Barra superior polida: abas com largura uniforme (`150px`), espaçamento generoso e textos perfeitamente centralizados (`textAlign = 'center'`).
    - Mini-painel de vitais (HP / MP / Classe + Ascensões) expandido para 340px com textos das barras e subclasses perfeitamente centralizados e legíveis.
    - **Seleção de Classe e Controles de Debug na Gameplay:** Botões das 4 classes (Warrior, Mage, Hunter, Rogue), botões de zoom (+ e -), botão Reset e indicador de zoom posicionados verticalmente no lado direito da tela (`canvas.width - 176px`, `Y = 68`), desobstruindo totalmente a visão abaixo do painel de Vitals.
    - **Tela de Ascendancy Panorâmica (12 Subclasses Simultâneas):** Organizada em 4 colunas verticais (1 por classe) com 3 cards de especialização cada, permitindo visualizar e selecionar até 2 Ascendências ativas de qualquer arquétipo sem necessidade de abas.
15. **Sprite Studio & Generator (`tests/sprite-generator.html` & `tests/SpriteGenerator.ts`):**
    - Aplicativo web interativo para navegador dedicado a fatiamento, inspeção, customização e exportação de sprites 16-bit chibi baseados na folha de referência (`public/textures/generator/reference_sheet.png`).
    - Suporte a 21 arquétipos recortados (Guerreiros, Magos, Paladinos, Ladinos, Feras, Orcs, Goblins, Esqueletos e Ceifador).
    - Modo duplo simplificado no painel esquerdo com apenas os dois botões principais no topo: `Sheet Slices` (sprites estáticos da folha) e `Animated GIFs` (visualização dos GIFs animados reais: Warrior, Archer, Knight, Paladin, Sword Maiden e Goblin).
    - Seleção direta via galeria visual lateral direita de todos os bonecos e GIFs.
    - Zoom em escala inteira (2x, 3x, 4x, 12x) com grid de pixels e sombra elíptica comutáveis.
    - Exportação de PNG em 32x32 nativo ou 8x HD com transparência para uso direto no jogo, além de download dos GIFs.
16. **Integração de Sprites Oficiais do Pacote de Personagens (`AssetsPack - 100x100`):**
    - Extração e integração direta das spritesheets oficiais dos 20 personagens (padrão 100x100 por frame).
    - **Visual Único para cada uma das 4 Classes:**
      - `WARRIOR`: Modelo oficial **Knight** com armadura de placas, espada e animações de Idle (6 frames), Walk (8 frames) e Attack (7 frames).
      - `MAGE`: Modelo oficial **Wizard** com manto, cajado mágico e animações completas.
      - `HUNTER`: Modelo oficial **Archer** com manto verde, aljava e arco e flecha.
      - `ROGUE`: Modelo oficial **Swordsman** com lâminas ágeis e vestimentas escuras.
    - Troca dinâmica de classe em tempo de execução via botões da UI reflete imediatamente o sprite animado correspondente na gameplay.
    - **Novos Monstros nas Masmorras:**
      - Spawns agora incluem variedade de inimigos: `Skeleton Warrior`, `Toxic Slime`, `Feral Werewolf`, `Armored Orc`, `Blood Demon` e `Orc Berserker`.
17. **Câmera com Zoom Dinâmico e Controles de Viewport (`GameEngine.ts`):**
    - Zoom dinâmico implementado na arena de combate/cidade variando de `50%` (0.5x grande angular) a `500%` (5.0x close-up nos pixels, com zoom padrão ajustado para 300% / 3.0x para nitidez da pixel art).
    - **Controle por Mouse Wheel:** Rolar a roda do mouse na gameplay aproxima ou afasta a visão suavemente em passos de 10% até o limite de 500%.
    - **Dois Botões de Zoom Dedicados na UI (+ e -):** Empilhados verticalmente no painel direito diretamente abaixo dos 4 botões de classes (`+ ZOOM IN` e `- ZOOM OUT`), acompanhados de um indicador de porcentagem atual (ex: `ZOOM: 300%`), permitindo aproximar até 500%.
    - **Câmera Travada no Jogador e Clamped aos Limites do Mapa:** A câmera segue o jogador suavemente, mas agora possui clamp estrito aos limites da arena (`1400x1400`). Quando o herói se aproxima das paredes ou bordas externas do mapa, a câmera para nos limites (`halfViewW` e `halfViewH`), impedindo completamente que a área preta/escura fora do cenário seja revelada.
    - **Área da Arena Quadrada Otimizada (`1400x1400`):** A dimensão padrão para todas as áreas de combate e cidades foi calibrada para `1400 x 1400` pixels simétricos, com paredes sólidas de perímetro nos 4 cantos. O jogador nasce no centro exato `(700, 700)`.
    - **Camera Culling no Renderizador:** O loop de renderização calcula o bounding box visível na tela baseado nas coordenadas da câmera clamped e só desenha os tiles e monstros dentro do viewport ativo (anti-alocação e máxima performance a 60fps).
    - **Separação Estrita entre Mundo e UI:** Apenas as entidades e tiles do jogo (piso, paredes, monstros, herói, números de dano) recebem a transformação do zoom e perseguição; toda a interface (HUD superior, vitais, botões, slots de habilidades, inventário e modal) permanece 1:1 estritamente nítida, sem deformações.
    - **Cálculo de Projeção Mouse-World (`screenToWorld`):** Baseado na posição exata da câmera clamped (`cameraX`, `cameraY`), garantindo que cliques no chão, ataques e mira do personagem continuem 100% precisos mesmo quando o jogador estiver encostado nas bordas do mapa.
18. **World Map Full HD (1920x1080) & Seletor de Atos Destravado (`WorldMapEngine.ts`):**
    - **Alinhamento dos Waypoints ao Pergaminho Ilustrado:**
      - Os waypoints do **Ato 1** foram posicionados nos marcos da arte de pergaminho: Vila inicial (**Oakhaven Town**) nas casas à esquerda `(480, 770)`, floresta densa (**Whispering Woods**) nos pinheiros `(430, 530)`, mina de ferro nos contrafortes `(620, 470)`, fazenda e ponte do moinho (**Windmill Farmlands**) no moinho de vento `(1040, 560)`, e a fortaleza final (**The Forsaken Keep**) no topo da torre gótica à direita `(1650, 280)`.
    - **Escala de Ícones e Hit-testing:**
      - Ícones reduzidos pela metade para manter a estética clássica de pixel art sem esticar a arte: Cidades em `20x20px`, Masmorras/Campos em `12x12px`, e Chefes em `32x32px`. Raio de clique calibrado proporcionalmente para seleção precisa.
    - **Seletor de Atos Desbloqueado e Visível:**
      - O ribbon central de navegação entre Atos (`< ACT I: THE FORSAKEN VALLEY >`) foi reposicionado para `Y = 74..118` (logo abaixo da barra persistente de navegação do jogo em `Y = 10..62`), permitindo alternar livremente entre os Atos 1, 2 e 3 sem sobreposição com a aba MAP do HUD.
19. **Sistema de Progressão de Zona por Mini-Boss & Iluminação de Trilha (`GameEngine.ts` & `WorldMapEngine.ts`):**
    - **Contador Oculto de Eliminações:** Cada inimigo derrotado acumula um contador interno (`zoneKillCount`) invisível ao jogador, mantendo a imersão sem poluir a interface.
    - **Invocação do Mini-Boss:**
      - Ao atingir a meta interna de eliminações (15 monstros), surge o Mini-Chefe da área com **sprite em tamanho 2x**, barra de vida reforçada e nome destacado (`Gorefang the Behemoth`, `Ironcrusher Warlord` ou `Malakor Voidstalker`), sem aura no chão para preservar o visual dos pixels.
      - Em zonas de Chefe (`boss`), o Boss de Ato já surge na arena.
    - **Conclusão de Área e Desbloqueio Direto:**
      - Ao derrotar o Mini-Boss/Chefe, o status da zona é alterado para **`cleared`**, garantindo drop de item Raro/Único e 250 de ouro.
      - O aviso dourado surge no topo: `AREA CLEARED! NEXT WAYPOINT UNLOCKED ON WORLD MAP`. O jogador pode navegar diretamente para o Mapa através da aba `MAP` a qualquer momento para escolher a próxima área.
    - **Iluminação Dourada da Trilha do Mapa Mundi:**
      - O método `markZoneCleared()` propaga o destravamento para o próximo estágio. A trilha entre o nó completado e o recém-liberado acende em âmbar dourado (`#BA8E23`), enquanto as rotas de mapas bloqueados permanecem em sépia escuro tracejado (`#4a3b2a`).
20. **Slots de Habilidades Passivas no Hotbar Inferior (`GameEngine.ts`):**
    - Adicionado um espaçamento equivalente a 1 slot à direita dos 4 slots de skills ativas (`1, 2, 3, 4`).
    - Implementados **2 slots de habilidades passivas** (`P1` e `P2`) desenhados com o mesmo padrão visual, moldura 9-slice, encaixe interno e badges dos slots de habilidades ativas, garantindo consistência total na interface.
21. **Botão de Reset do Personagem (`GameEngine.ts`):**
    - Adicionado botão **`RESET`** empilhado diretamente abaixo do botão `- ZOOM OUT` no painel lateral esquerdo.
    - Ao ser clicado, reseta o personagem para o **Nível 1**, zera o ouro para 0, limpa todas as alocações da árvore de passivas, restaura os pontos disponíveis para 0 e recalcula os atributos vitais e de combate para os valores iniciais da classe selecionada.
22. **Sistema de Nível, Barra de XP e Notificação de Level Up (`GameEngine.ts`):**
    - **Progressão de Nível e Recompensas:**
      - Inimigos concedem experiência real ao serem abatidos (35 XP monstros comuns, 180 XP mini-bosses, 450 XP chefes de ato).
      - Ao atingir o limiar de experiência (`nextLevelXp = 100 * 1.22^(level - 1)`), o personagem sobe de nível imediatamente.
      - Cada level concedido restaura totalmente os pontos de vida (HP) e mana (MP) para o valor máximo e adiciona **+1 ponto de habilidade passiva** na Árvore de Constelações (`passiveTree.availablePoints++`).
    - **Barra de XP Dedicada no Mini-Painel de Vitais:**
      - Painel de vitais do canto superior esquerdo expandido para acomodar a barra de XP (`#d97706`) posicionada diretamente abaixo da barra de Mana.
      - Indicador em fonte pixel com leitura em tempo real: `LVL {level} • XP {current} / {next} ({pct}%)`.
    - **Mensagem Visual de Level Up:**
      - Anúncio textual flutuante dourado de celebração `LEVEL UP!` sobre a cabeça do personagem (sem poluição visual ou efeitos no solo).
23. **Diretório de Áudio e Retro SFX Studio (`public/audio/` & `tests/sfx-studio.html`):**
    - Criada a pasta oficial de áudio do projeto em `public/audio/` para armazenamento de arquivos de som (`.wav`, `.mp3`, `.ogg`).
    - Desenvolvido o aplicativo de testes interativo **`tests/sfx-studio.html`** acessível via navegador em `http://localhost:5173/tests/sfx-studio.html`.
    - Inclui osciloscópio de onda em tempo real (Web Audio API), sintetizador chiptune ajustável (frequência, tipo de onda, ruído, decaimento) e 16 presets divididos em 4 categorias:
      - **Combate:** `Sword Slash`, `Blunt Hit`, `Fireball Cast`, `Arrow Shot`.
      - **Dano & Monstros:** `Monster Hurt`, `Monster Death`, `Player Hurt`, `Critical Strike`.
      - **Progressão & Recompensas:** `Level Up!`, `Gold Drop`, `Rare Drop`, `Unique Drop`.
    - **Endpoint de Substituição Automática (`/api/save-audio`):** O servidor Vite conta com middleware dedicado que recebe o áudio em PCM gerado no estúdio e sobrescreve o arquivo diretamente na pasta `public/audio/` com apenas 1 clique no botão `Substituir Direto no public/audio/`, sem necessidade de downloads manuais pelo navegador.
    - **Catálogo de 17 Arquivos de Exemplo em `public/audio/` (com README.md):**
      - **Combate:** `slash.wav` (corte de lâmina), `blunt_hit.wav` (impacto contundente), `fireball.wav` (disparo de fogo), `arrow_shot.wav` (arco e flecha).
      - **Dano & Monstros:** `hit.wav` (impacto geral), `crit_hit.wav` (crítico metálico), `monster_hurt.wav` (monstro ferido), `monster_death.wav` (derrota do monstro), `player_hurt.wav` (herói ferido).
      - **Loot & Progressão:** `coin.wav` (ouro), `item_rare.wav` (drop raro), `item_unique.wav` (drop único), `level_up.wav` (subir de nível), `area_clear.wav` (área vencida).
      - **Interface & Consumíveis:** `potion_drink.wav` (usar poção), `ui_click.wav` (clique em botões), `tree_node.wav` (alocar estrela da constelação).
24. **Integração do Subsistema de Áudio na Gameplay (`src/AudioManager.ts` & `src/GameEngine.ts`):**
    - Criado o singleton `AudioManager` com carregamento em memória (zero allocation em ticks de 60fps), compatibilidade com Web Audio API, volume master calibrado para **15% (`soundVolume = 0.15`)** e micro-variação de pitch para sons naturais.
    - Suporte a aliases para aceitar tanto arquivos em snake_case quanto camelCase (ex: `critHit.wav` / `crit_hit.wav`).
    - **Gatilhos de Áudio Ativos no Jogo:**
      - **Ataque do Herói:** `slash.wav` (Warrior/Rogue), `fireball.wav` (Mage) e `arrow_shot.wav` (Hunter).
      - **Impacto no Alvo:** `hit.wav` para acertos normais e `crit_hit.wav` para acertos críticos.
      - **Dano Sofrido pelo Herói:** `player_hurt.wav` quando o monstro acerta o personagem.
      - **Derrota de Monstro:** `monster_death.wav` e `coin.wav` disparados simultaneamente.
      - **Drops de Equipamento:** `item_rare.wav` para itens Raros e `item_unique.wav` para Únicos.
      - **Vitória em Mini-Boss:** `area_clear.wav` ao completar o mapa.
      - **Subir de Nível:** `level_up.wav` ao atingir a meta de XP.
      - **Interface e Consumíveis:** `potion_drink.wav` (teclas Q/E), `ui_click.wav` (teclas P/I/M) e `tree_node.wav` ao alocar estrelas na Árvore de Constelações.







25. **Escala Global de Fontes Dinamica (+ FONT / - FONT):**
    - Adicionada propriedade fontScale (de 0.7x a 1.5x) e helper getFont(baseSize) no GameEngine.ts.
    - Dois botoes lado a lado (+ FONT e - FONT) adicionados logo abaixo do botao RESET e do indicador de zoom, acompanhados de um badge indicador FONT: XX%.
    - Todas as declaracoes de fontes e textos das interfaces (HUD, hotbars, botoes e modais) agora utilizam this.getFont(tamanho) para responder instantaneamente a escala.
    - O delimitador de exclusao de cliques de movimentacao do mouse no chao (isOverRightUI) foi estendido para cobrir a area dos botoes sem vazamento de clique.

26. **Suporte Dinamico a Spritesheets de Monstros e Herois (200% Resolution):**
    - O recorte de frames nos spritesheets de monstros e classes heroi foi tornado 100% dinamico (baseado na altura real da textura tex.height em vez de valores fixos de 100px).
    - Suporta spritesheets de 100x100, 200x200, 400x400 ou resolucoes superiores geradas no Aseprite sem distorcao, sem corte de frames e sem perda de animacao.

27. **Animacoes de Ataque Dinamicas e Sequenciais (Heroi e Monstros):**
    - O carregamento de texturas agora mapeia explicitamente Attack01, Attack02 e Attack03 para todas as 4 classes (Warrior, Mage, Hunter, Rogue) e monstros.
    - O Heroi agora cicla sequencialmente seus golpes basicos em combo (Warrior ate Attack03, Mage/Hunter/Rogue com Attack01/Attack02) com tempo de cooldown escalando com o atributo de Attack Speed.
    - Os monstros tambem alternam dinamicamente entre suas variantes de ataque durante o combate corpo a corpo.

28. **Animacoes de Dano Sofrido (Hurt) e Morte (Death) Dinamicas:**
    - Integradas texturas de Hurt e Death para as 4 classes de herois e todos os monstros normais e chefes.
    - Ao sofrer dano (sem morrer), a animacao Hurt e engatilhada brevemente sem interromper desnecessariamente o fluxo de combate.
    - Ao atingir 0 de vida, o monstro entra no estado Death, executa a animacao completa de queda/morte travando no frame final, e apos o temporizador conclui o loot/recompensa e respawn limpo.
    - Se a vida do jogador zerar, a animacao de Death e executada com respawn suave no centro da arena apos 1.2 segundos.

29. **Correcao de Loop Infinito na Morte de Monstros (Immunity & Targeting Filter):**
    - Monstros em estado Death ou com hp <= 0 agora sao estritamente ignorados no loop de busca de alvos do Auto-Combat, no clique do mouse e no calculo de colisao de dano (triggerAttack).
    - Corrigido o bug onde o heroi continuava atingindo corpos de monstros em animacao de morte no chao, gerando drops, ouro, dano e XP infinitos.

30. **Separacao Visual de Equipamento e Inventario (Layout Modular Vertical na Direita):**
    - O painel direito foi dividido em duas janelas ornamentadas independentes:
      1. Janela Superior (EQUIPMENT): Dimensoes 475x410px, exibindo o paperdoll com os 11 slots de armaduras e armas, alem do botao [X] de fechar.
      2. Janela Inferior (INVENTORY & SATCHEL): Dimensoes 475x485px, exibindo a grade 5x4 da mochila (slots de 48px), o slot de lixeira [X] e o botao SORT BAG alinhado a direita.
    - Assegurada a area central da tela 1920x1080 totalmente desimpedida para futuras interacoes com NPCs, Forja e Crafting sem sobreposicao com a tela de atributos ou itens.

31. **Ajuste Fino de Posicionamento dos Slots de Equipamento e Mochila:**
    - **Equipamentos:** Slots movidos para a esquerda (`eqCenterX = 1550`) e descidos verticalmente (`y` inicial em 155px com incremento de 58px por fileira), liberando espaco util a direita do frame de equipamentos.
    - **Mochila (Satchel Grid):** Grid 5x4 reposicionado para baixo (`gridStartY = 598`), titulo descido para manter o respiro visual, e slot de lixeira / botao `SORT BAG` ajustados para a base (`y: 850` e `y: 856`).
    - Todos os manipuladores de eventos (`openContextMenuAt`, `handleInventoryMouseDown` e `handleInventoryMouseUp`) sincronizados com precisao para garantir drag-and-drop, clique direito e ordenacao sem falhas.

32. **Reposicionamento do Ouro e Botao de Configuracoes na Barra Superior:**
    - **Contador de Gold:** Movido do canto direito para ficar diretamente ao lado do nome da area/mapa no banner da esquerda (`• GOLD: X`), unificando as informacoes de regiao e recompensa.
    - **Botao de Configuracoes (`CFG`):** Adicionado na extremidade direita da barra superior (`x: canvas.width - 66`, `y: 16`, tamanho 38x38), com estilo de moldura e soquete identico aos slots de habilidades.
    - **Sprite Sheet Interativo (32x64):** O arquivo `public/textures/icons/actions/settings.png` contem 2 frames de 32x32:
      - Frame superior (`srcY = 0`): Estado normal de repouso.
      - Frame inferior (`srcY = 32`): Estado hover destacado quando o ponteiro do mouse esta sobre o botao.
    - **Persistencia Global:** O botao permanece visivel e clicavel em todas as visoes que compartilham a barra superior (Combate, Arvore de Passivas, Ascendancy, Inventario e Mapa Mundi).

33. **Icone do Jogo Definido (icon.ico):**
    - Arquivo `icon.ico` integrado na pasta `public/` (tanto como `/icon.ico` quanto `/favicon.ico`).
    - Configurada a tag `<link rel="icon" type="image/x-icon" href="/icon.ico" />` no `<head>` do `index.html` para exibição na aba do navegador e janelas web.

34. **Suporte a Spritesheets 32x64 (Normal & Hover) para Botoes de Acao e Hub:**
    - **Ícone de Mochila (`bag.png`):** Normal (`srcY = 0`), hover/ativo (`srcY = 32`).
    - **Ícone de Auto Combat (`auto_combat.png`):** Normal (`srcY = 0`) quando desligado, hover/ativo (`srcY = 32`) quando o mouse está sobre o botão ou quando o combate automático está ligado.
    - **Ícone de Árvore de Passivas (`passive_tree.png`):** Normal (`srcY = 0`), hover/ativo (`srcY = 32`) quando o mouse passa por cima ou com a árvore aberta.
    - O loop do Utility Hub agora processa dinamicamente qualquer spritesheet de 32x64 sem necessidade de código duplicado.

35. **Remoção da Borda Vermelha de Hover e Realocação do Botão de Ascendancy:**
    - **Remoção do Vermelho no Hover dos Botões:** Os botões do Utility Hub não utilizam mais `buttonHovered9-Slice` no hover (que causava o contorno vermelho indesejado); utilizam `buttonNormal9-Slice` estritamente limpo e elegante, deixando o feedback visual exclusivamente a cargo do frame iluminado (hover) do próprio sprite 32x64 e do badge numérico/letra (`#fef08a`).
    - **Ascendancy Realocado para o Utility Hub:**
      - Removida a aba textual `ASCENDANCY` da barra superior para manter a navegação limpa (ficando apenas `TOWN/COMBAT` e `MAP`).
      - Adicionado o 4º slot no Utility Hub inferior direito: `ASC [K]`, renderizado com o sprite 32x64 de `ascendancy.png` (com os estados normal e iluminado).
      - Mapeada a tecla de atalho `K` e adicionado suporte a clique de mouse com áudio de interface (`ui_click`).

36. **Padronização Global de Efeito Sonoro em Botões (`ui_click`):**
    - Todo clique interativo de botão da interface do jogo agora dispara automaticamente o som de feedback `ui_click` (`audio.play('ui_click', 0.6)`).
    - Abrange: abas de navegação da barra superior, botão de configurações, botões de atos e viagem no mapa mundi, seletores verticais de classe, botões de zoom (+ e -), botão Reset de nível, botões de escala de fonte (+ e -), slots do Utility Hub, botão Reset da árvore de passivas, botão [X] de fechar do inventário, botão Sort Bag, cards de especialização de Ascendancy e opções do menu de contexto.

37. **Travamento de Progressão dos Atos e Cidades (`WorldMapEngine.ts`):**
    - **Bloqueio das Cidades Iniciais e Primeiros Mapas de Combate:**
      - **Ato 2 (`act2_stage1` - Port of Shadows & `act2_stage2` - Sunken Docks):** Nascem estritamente bloqueados (`locked`, nome em vermelho) e são desbloqueados em conjunto (`unlocked`) assim que o Boss do Ato 1 (`act1_stage8` - *The Forsaken Keep*) é derrotado (`cleared`).
      - **Ato 3 (`act3_stage1` - Iron Bastion & `act3_stage2` - Scorched Slopes):** Nascem estritamente bloqueados (`locked`, nome em vermelho) e são desbloqueados em conjunto (`unlocked`) assim que o Boss do Ato 2 (`act2_stage8` - *Lair of the Leviathan*) é derrotado (`cleared`).
    - **Bloqueio da Navegação de Atos (`>`):** A seta para avançar o ato no cabeçalho do mapa fica cinza inativa e não permite clique se o Boss do Ato correspondente não tiver sido concluído.

38. **Tela de Carregamento nas Transições de Área (`GameEngine.ts`):**
    - **Transição Cinematográfica com Fade e Cortina Escura:**
      - **Duração do Carregamento:** 2.5s com progresso linear e texto de porcentagem (`0%` a `100%`).
      - **Layout & Tipografia:**
        - Título `MYRIAD TALES` no topo superior (`y = 220`).
        - Dicas dinâmicas de combate/lore sem acentos no centro da tela (`y = 510`).
        - Barra de progresso inferior centralizada (`y = 994`), com slot escuro (`#0a0000`) e preenchimento em vermelho rubi (`#750601`).
        - Animação de rotação contínua do sprite `loading_icon.png` (9 frames de 16x16 escalados para 48x48) no canto inferior direito, com centro vertical perfeitamente alinhado com a barra de progresso.
    - **Corte Imediato e Plano Escuro de Revelação (`fade_out`):**
      - Ao atingir 100%, todos os textos, barras e ícones da tela de carregamento são cortados instantaneamente.
      - Um plano escuro (`#050204`) sobreposto ao mapa recém-carregado esmaece suavemente durante 1.0s, revelando o cenário e os monstros emergindo das sombras.
    - **Assets Padronizados Prontos para Edição:**
      - Fundo estático: `public/textures/ui/loading/loading_bg_act1.png` (1920x1080).
      - Moldura/Borda da barra: `public/textures/ui/loading/loading_bar_frame.png` (640x24).
      - Ícone animado: `public/textures/ui/loading_icon.png` (144x16).
    - **Ambiente de Sandbox:** Disponível e testável em `tests/loading-sandbox.html` e `tests/sandboxLoading.ts`.

39. **Renderização com Ordenação por Profundidade Y-Sorting (`GameEngine.ts`):**
    - **Eliminação de Falhas de Sobreposição Visual:**
      - Anteriormente, todos os monstros eram desenhados primeiro e o herói era desenhado por último, fazendo com que o jogador ficasse incorretamente na frente de monstros posicionados abaixo dele no eixo Y.
      - Com a nova implementação, qualquer entidade (herói, monstro comum, mini-chefe ou chefe) com coordenada `y` menor é desenhada primeiro (ao fundo), e entidades com `y` maior são desenhadas sobrepostas na frente.
    - **Arquitetura Zero-Allocation (Anti-Garbage Collection):**
      - Utilizado o buffer reutilizável `ySortList: { type: 'hero' | 'monster'; y: number; index: number }[]` como propriedade fixa da classe.
      - A cada frame do loop `draw()`, o tamanho do buffer é resetado com `this.ySortList.length = 0` (sem criar novos arrays nem instanciar objetos no heap), preenchido com as entidades ativas e ordenado via `sort((a, b) => a.y - b.y)` de alta performance, garantindo 60 FPS contínuos e sem picos de GC.

40. **Escala Dinâmica do Cursor do Mouse (`GameEngine.ts`):**
    - **Controles de Acessibilidade e Tamanho do Cursor:**
      - Adicionados os botões `+ CURSOR` e `- CURSOR` posicionados na lateral direita logo abaixo dos botões de escala de fonte (`FONT`).
      - Variação dinâmica entre **75% e 200%** (em passos de 25%) com badge numérico em tempo real (`CURSOR: 100%`).
      - O redimensionamento é realizado via offscreen Canvas preservando o estilo pixel art sem interpolação suave (`imageSmoothingEnabled = false`) e aplicando via CSS `cursor: url(...) 0 0, auto` com hotspot preciso na ponta do triângulo (`0, 0`).
      - Integração completa com o sistema de som `ui_click` ao interagir com os botões.
    - **Isolamento de Cliques na UI Lateral Direita (`isOverRightUI`):**
      - A zona de bloqueio de cliques no chão e hold-to-walk foi estendida de `y <= 400` para `y <= 620` (`this.mouseX >= canvas.width - 180 && this.mouseY <= 620`).
      - Garante que nenhum clique em qualquer botão da coluna lateral direita (Classes, Zoom, Reset, Fonte ou Cursor) vaze ou dispare movimento acidental do herói no chão da arena.

41. **Arquitetura de Ajudantes / Companheiros de Combate (Roadmap):**
    - **Inspiração Diablo 2 (Hirelings / Pets):**
      - Sistema de companheiro leal que segue o jogador na arena de combate.
      - **Sem necessidade de equipamentos ou inventário próprio:** O ajudante escala seu dano e sobrevivência dinamicamente com base no nível e atributos do jogador.
      - **3 Arquétipos de Suporte Carismáticos com Auras:**
        1. *O Velho Guardião:* Humano idoso e veterano rabugento que reclama constantemente das dores nas costas e do peso da armadura. Frontline melee, projeta uma **Aura de Proteção** constante concedendo Armadura e regeneração de vida (`+HP/s`) ao jogador, além da habilidade ativa de Provocação (*Taunt* que atrai os monstros para si).
        2. *O Cão Artilheiro:* Um cachorro falante e simpático carregando uma torreta mecânica montada nas costas (*turret*). Atacante à distância de disparos velozes, projeta uma **Aura de Fúria/Velocidade** constante concedendo velocidade de ataque e chance crítica ao jogador, com rajadas concentradas de tiros perfurantes (sem knockback).
        3. *O Mago Anão:* Um anão erudito e sabichão que se gaba de conhecer todos os segredos arcanos do cosmos. Suporte mágico orbitando o jogador, projeta uma **Aura de Meditação** constante concedendo regeneração acelerada de Mana (`+MP/s`), com pulsos periódicos de congelamento e choque em área.
      - **Integração Técnica:**
        - Entidade renderizada através do buffer de **Y-sorting** do `GameEngine.ts` para sobreposição perfeita de profundidade.
        - Gerenciamento e contratação por Gold no hub da cidade através do NPC *Capitão dos Mercenários* (`[TASK-02]`).

42. **Sprites Oficiais dos NPCs em Pixel Art 32x32 (`public/textures/npcs/`):**
    - **Integração dos Sprites Finais Desenhados:**
      - Sprites de pixel art puros em **`32x32` pixels** nativos com fundo transparente, perfeitamente integrados e em harmonia com o estilo chibi 16-bit do jogo.
      - Armazenados na pasta oficial `public/textures/npcs/`:
        1. `blacksmith.png` (32x32): Blacksmith.
        2. `shopkeeper.png` (32x32): Shopkeeper.
        3. `guardian.png` (32x32): Guardian.
        4. `captain.png` (32x32): Captain (responsável pelos Ajudantes / Mercenários).
      - **Pré-carregamento no `GameEngine.ts`:**
        - Mapeados e pré-carregados no dicionário de texturas via `loadPackTextures`:
          - `npc_blacksmith` -> `/textures/npcs/blacksmith.png`
          - `npc_shopkeeper` -> `/textures/npcs/shopkeeper.png`
          - `npc_guardian` -> `/textures/npcs/guardian.png`
          - `npc_captain` -> `/textures/npcs/captain.png`
      - **Regras de Spawn Condicional por Cidade/Ato (`setupTownNPCs`):**
        - **Ato 1 (`act1_stage1` - Oakhaven Town):** Apenas `Guardian` e `Shopkeeper`.
        - **Ato 2 (`act2_stage1` - Port of Shadows):** `Guardian`, `Shopkeeper` e `Blacksmith`.
        - **Ato 3 (`act3_stage1` - Iron Bastion):** `Guardian`, `Shopkeeper` e `Captain`.
      - **Renderização e Interação:**
        - Suporte dinâmico a formatos de spritesheet de NPCs: detecta automaticamente folhas de 100x100 (desenhadas em 80x80) e folhas tradicionais de 32x32 como a do Guardian 192x32 (desenhada 1:1 em 32x32 ancorada no chão), mantendo altura visual de ~18px idêntica ao herói.
        - Exibem nameplate dourado limpo alinhado acima da cabeça (`y - 48`) apenas com o nome do NPC.
        - Clicar sobre um NPC na cidade abre a aba de inventário do jogador (`activeView = 'inventory'`).

43. **Chefes de Ato Oficiais: Blood Monster (`public/textures/monsters/blood_monster_*`):**
    - **Integração das Spritesheets Oficiais do Blood Monster:**
      - Extraídas do pacote oficial `Tiny RPG Character Asset Pack 02` (padrão 100x100 por frame):
        - `blood_monster_Idle.png` (6 frames de 100x100)
        - `blood_monster_Walk.png` (8 frames de 100x100)
        - `blood_monster_Attack01.png` (8 frames de 100x100)
        - `blood_monster_Attack02.png` (8 frames de 100x100)
        - `blood_monster_Hurt.png` (4 frames de 100x100)
        - `blood_monster_Death.png` (4 frames de 100x100)
      - Registradas no `loadPackTextures` com prefixo `blood_monster`.
    - **Configuração Escalar dos 3 Atos (`spawnMiniBoss(true)`):**
      - **Ato 1 (The Forsaken Keep):** `Malakor, Blood Overlord` (1800 HP, Velocidade 100, Escala 2.0x, textura oficial `blood_monster`).
      - **Ato 2 (Lair of the Leviathan):** `Gorgoroth, Leviathan of Blood` (3600 HP, Velocidade 110, Escala 2.0x, textura oficial `blood_monster`).
      - **Ato 3 (The Crimson Peaks):** `Ignis Bloodreaper, Apex of Doom` (6500 HP, Velocidade 125, Escala 2.0x, textura oficial `blood_monster`).
    - **Comportamento e Barra de Vida:**
      - Barra de vida de chefe alargada (`barW = 70`) em vermelho escarlate (`#ef4444`) com nome exibido em destaque e congelamento de frame de morte no chão ao ser derrotado.


44. **Nitidez e Recorte das Animações Idle das 4 Classes de Heróis:**
    - **Restauração Nativa 1:1 das Spritesheets Idle (`public/textures/hero/*_Idle.png`):**
      - As animações `Idle` das 4 classes (`warrior_Idle.png`, `mage_Idle.png`, `hunter_Idle.png`, `rogue_Idle.png`) foram restauradas diretamente para suas matrizes nativas pixel art de 600x100 (6 quadros de 100x100), removendo artefatos de interpolação.
    - **Renderização Pixel-Perfect e Desativação de Suavização no Canvas:**
      - Adicionada a instrução explícita `this.ctx.imageSmoothingEnabled = false` no pipeline de renderização do mundo logo após o transform da câmera no [GameEngine.ts](file:///c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/GameEngine.ts).
      - Aplicado alinhamento inteiro (`pixel snapping`) na posição de câmera (`Math.round(this.player.x)` e `Math.round(this.player.y)`), eliminando o desfoque de subpixel do navegador durante estados de repouso ou aproximação com zoom alto (até 500%).
    - **Zoom e Escala de Fonte Padrão:**
      - Zoom de câmera inicial configurado para `5.0` (500%).
      - Escala global de fontes ajustada para `1.2` (120%) por padrão, garantindo excelente legibilidade em toda a interface.

45. **Tela de Configurações e Laboratório de Testes (Settings & Test Lab Dedicated View):**
    - **Visualização Exclusiva e Limpeza da Gameplay:**
      - Acessível pelo botão `CFG` na barra superior ou alternável com `Escape`. A tela principal de combate/cidade fica oculta, exibindo unicamente o cabeçalho superior e uma única janela unificada esticada (`width: canvas.width - 48px`, `height: canvas.height - 94px`) com moldura 9-slice rúnica ocupando todo o enquadramento até próximo às bordas.
      - Na visualização de Settings, os botões de abas centrais do topo (`MAP` e `TOWN` / `COMBAT`) são completamente ocultados, mantendo o topo limpo e reservado para as abas internas da própria janela e o botão `CFG` para fechá-la.
      - Todos os botões laterais de debug (seleção de classes, zoom e escalas) foram permanentemente removidos da tela de jogo.
    - **Navegação Superior por 3 Abas (`GRAPHICS`, `AUDIO`, `DEVTOOLS`):**
      - **Aba GRAPHICS:**
        - Títulos padronizados em amarelo ouro (`#fef08a`) e sem prefixos numéricos (`CAMERA ZOOM`, `FONT SCALE`, `CURSOR SCALE`).
        1. **CAMERA ZOOM:** Controles `-`, `+` e botão compacto `RESET` (restaura 500%) com leitura em tempo real da porcentagem.
        2. **FONT SCALE:** Controles `-`, `+` e botão compacto `RESET` (restaura 120%) da fonte CozetteVector.
        3. **CURSOR SCALE:** Controles `-`, `+` e botão compacto `RESET` (restaura 100%) do cursor triangular.
      - **Aba AUDIO:**
        - Títulos padronizados em amarelo ouro (`#fef08a`):
        1. **MASTER AUDIO:** Botão de switch global (`ON` / `OFF`) para controle de som geral.
        2. **SOUND EFFECTS:** Botão de switch específico (`ON` / `OFF`) para efeitos de magias, ataques e impactos de combate.
      - **Aba DEVTOOLS:**
        1. **Switch Hero Class:** 4 botões compactos na lateral direita (`WARRIOR`, `MAGE`, `HUNTER`, `ROGUE`) com indicador `ACTIVE` em verde para alternância de classe em tempo de execução.

46. **Bloqueio de Área Escura e Limites de Câmera (Camera Viewport Clamping):**
    - **Contenção Estrita do Viewport dentro dos Limites do Cenário:**
      - Implementado algoritmo de clamping na câmera em [GameEngine.ts](file:///c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/GameEngine.ts) via `updateCamera()`.
      - As coordenadas da câmera (`cameraX`, `cameraY`) são limitadas entre `halfViewW` e `mapWidth - halfViewW`, e entre `halfViewH` e `mapHeight - halfViewH`.
      - Quando o herói anda em direção às paredes ou extremidades do mapa (ex: próximo a `x = 70` ou `x = 1330`), a câmera trava na borda do cenário sem avançar para o espaço vazio escuro além da arena.
      - As funções de projeção de clique `screenToWorldX` e `screenToWorldY` operam diretamente sobre as coordenadas da câmera travada, assegurando que o clique para andar e os ataques funcionem com máxima exatidão perto das bordas.
      - O zoom mínimo `minCameraZoom` foi ajustado para `1.38` (1920 / 1400 = 1.3714), garantindo matematicamente que o viewport Full HD 1080p jamais mostre o exterior das áreas de 1400x1400 mesmo em zoom máximo para trás.

47. **Sistema de Interação com NPCs e Comércio (Town NPCs & Merchant Shop):**
    - **Integração Visual com a Tela de Inventário:**
      - Ao clicar em qualquer NPC nas cidades (`Guardian`, `Shopkeeper`, `Blacksmith`, `Captain`), a visão de inventário e equipamentos do jogador é aberta na lateral direita, enquanto um modal rúnico central (`960x880` px) é exibido entre os vitais (esquerda) e a mochila (direita).
      - Moldura rúnica superior com avatar animado do NPC em `dialog_retrat.png`, nome dourado em maiúsculas e subtítulo de função.
    - **Loja do Mercador (`Shopkeeper`):**
      - **Catálogo de Mercadorias:** 6 itens à venda (poções de vida, poções de mana e 4 equipamentos de combate gerados proceduralmente e escalados pelo nível do Ato).
      - **Cards de Produto:** Cada item possui miniatura, indicador de raridade, tipo, iLvl, custo em Gold e botão de compra `BUY` (verde se puder pagar, vermelho `NO GOLD` se insuficiente).
      - **Restock:** Botão para renovar o catálogo de mercadorias por 25 Gold (`RESTOCK (25G)`).
      - **Sistema de Venda Intuitivo:** O jogador pode arrastar qualquer item indesejado da sua mochila para dentro do modal do mercador para vendê-lo imediatamente por Gold com efeito sonoro de moedas.
      - **Tooltip Flutuante:** Passar o mouse sobre qualquer item da loja exibe o tooltip rúnico com todos os atributos, afixos e bônus.
    - **Balão de Fala Intermediário com Retrato (`dialog_box_medium` & `dialog_retrat`):**
      - **Escala e Legibilidade em 1080p:** O balão de fala utiliza dimensões generosas (`460x196` px) e a moldura do retrato (`100x100` px), proporcionando leitura imediata e confortável da fonte no canvas Full HD.
      - **Posição Fixa no Centro Inferior da Tela (Screen Space):** Em vez de se deslocar pelo mundo, todo o conjunto (Retrato + Balão + Botão de Ação) é renderizado como HUD fixo no centro inferior da tela (`this.canvas.height - bh - 24`), perfeitamente acessível e estável independente do zoom ou movimento da câmera.
      - **Alinhamento do Retrato e do Botão:** A moldura do retrato fica encostada à esquerda do balão (`rx = startX`, `bx = startX + rw - 12`), e o botão de ação direto (`SHOP`, `TASKS`, `FORGE`, `PETS`) com `210x38` px fica posicionado no canto inferior direito, bem rente ao fim do balão (`actBtnX = bx + bw - actBtnW - 20`, `actBtnY = by + bh - actBtnH - 18`).
      - **Fotos/Retratos PNG Dedicados:** Criados os arquivos PNG individuais na pasta `public/textures/npcs/portraits/` (`guardian.png`, `shopkeeper.png`, `blacksmith.png`, `captain.png`), permitindo substituição e customização direta de arte sem alterar as spritesheets de animação. Tanto o balão inferior quanto o modal central de NPC priorizam essas imagens.
      - **Interação por Proximidade e Tecla [F] (Sem clique de mouse no NPC):** O clique de mouse diretamente no NPC foi removido para evitar interferências com movimentação e ataques. Ao se aproximar de qualquer NPC na cidade (raio de 80px), surge suavemente apenas o texto compacto `[F] INTERACT` em dourado com sombra projetada sobre a cabeça do jogador. Pressionar `F` abre o balão de diálogo e retrato do NPC no centro inferior da tela. Caso o jogador se afaste (distância > 110px), o diálogo se encerra automaticamente.
      - **Abertura do Modal e Comércio:** A transição para o modal central e abertura da mochila ocorre ao clicar no botão de ação (`SHOP`, `TASKS`, `FORGE`, `PETS`). Clicar fora no chão ou pressionar `Escape` descarta o diálogo.
    - **Diálogos e Objetivos (`Guardian`, `Blacksmith`, `Captain`):**
      - Diálogos atmosféricos de lore narrados pelos guardiões e mestres de cada cidade.
      - Caixa destacada de objetivo da expedição atual (`CURRENT EXPEDITION OBJECTIVE`), orientando o jogador sobre a progressão do Ato e a localização do chefe.
      - Fechamento rápido por botão `[X]` dedicado ou tecla `Escape`.
