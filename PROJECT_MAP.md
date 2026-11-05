├── Tasks.md                   # Roadmap ativo de tarefas planejadas e concluidas
├── PROJECT_MAP.md             # Documentacao de arquitetura e historico
└── src/
    ├── main.ts                    # Entry point initializing GameEngine
    ├── GameEngine.ts              # Main loop, UI, combat, render, inputs
    ├── ItemGenerator.ts           # Procedural item generation, affixes, rarities
    ├── ObjectPool.ts              # Object pooling for damage numbers and monsters
    ├── PassiveTree.ts             # Passive tree logic and constellation engine
    ├── SkillDatabase.ts           # Authoritative database and definitions for all 32 Active Skills
    ├── CloudSaveManager.ts        # Supabase PostgreSQL persistence and resilient LocalStorage fallback
    └── AudioManager.ts            # Sound synthesis and Web Audio engine

---

## 3. Subsistemas Implementados e Estado Atual

### A. Barra Superior e Navegacao (`GameEngine.ts`)
* **Visual:** Barra Ornate Dark Red persistente no topo da tela em todas as visoes.
* **Abas Centrais:**
  1. `COMBAT` / `TOWN` (`activeView = 'game'`) - Retorna a arena de combate ou cidade em tempo real.
  2. `MAP` (`activeView = 'map'`) - Visualizacao dos Atos 1, 2 e 3 com waypoints navegaveis.
* **HUD do Jogador:**
  - Painel de Vitals no canto superior esquerdo (`x: 16`, `y: 68`, `w: 340`, `h: 124`) com barras arredondadas de HP e MP (3-slice).
  - Indicador de Classe na linha 1 em dourado destacado (`#fef08a`) e Ascensoes ativas na linha 2 em azul suave (`#93c5fd`).
  - **Area de Debuffs (Status Negativos):** Posicionada imediatamente a direita do painel de vitais (`x: 368`, `y: 78`). Renderiza uma fileira horizontal com espacamento de 6px (`debSpacing: 6px`) suportando multiplos status simultaneos (Chill, Bleed, Poison, Burn, Shock, Stun, Curse). Cada debuff exibe socket 28x28 (`buttonPressed9-Slice`) com borda vermelha `#ef4444`, icone pixel art (`tex_debuff_*`), contador regressivo em fonte 6px (`timer.toFixed(1) + 's'`) e tooltip informativo individual ao passar o mouse. Cliques na area sao bloqueados dinamicamente (`isOverVitalsMini`) para evitar movimentacao acidental. Zero-allocation estrito no loop de desenho.

### B. Controles e Movimentacao do Jogador (`GameEngine.ts`)
* **Movimentacao Hibrida (Teclado ou Mouse):**
  - **Teclado:** `W`, `A`, `S`, `D` ou Setas do teclado para movimentacao direta.
  - **Mouse (Click-to-Move / Hold-to-Walk com Isolamento Estrito de Chao):** Clique com botao esquerdo estritamente no chao da arena quando em jogo ativo (`activeView === 'game'`) define o ponto de destino (ponto amarelo `rgba(250, 204, 21)` com fade suave). Cliques dentro ou sobre quaisquer janelas e sobreposicoes de interface (`Map`, `Tree`, `Ascendancy`, `Spellbook`, `Inventory`, `Settings`, painel de vitais ou barras de topo) possuem isolamento estrito via interceptacao e retornos antecipados (`return;`), impedindo que o evento de clique vaze para a arena de combate, dispare ataques acidentais (`triggerAttack`) ou defina posicoes de caminhada indesejadas (`targetMovePos` e `isGroundClickStarted`). Clicar sobre um monstro com a tela de jogo ativa prioriza o ataque.
* **Combat & Survival Hub (Canto Inferior Esquerdo):**
  - **Fileira Superior (Pocoes de Sobrevivencia):**
    - `Q`: Consome **Pocao de Vida** (`LIFE / HP`).
    - `E`: Consome **Pocao de Mana** (`MANA / MP`).
  - **Fileira Inferior (Magias de Classe):**
    - `1`, `2`, `3`, `4`: 4 slots de habilidades ativas em linha com indicacao visual de socket, nome da skill equipada, cor da afinidade de dano e contagem regressiva de cooldown (`cd.toFixed(1)s`) com overlay escuro. Clicar no slot ou pressionar as teclas `1`, `2`, `3`, `4` conjura a habilidade (`castSkill`).
* **Utility Hub (Canto Inferior Direito):**
  - `0`: Alterna **Combate Automatico** (`AUTO`) com feedback visual ligado/desligado.
  - `P`: Alterna para a **Arvore de Passivas** (`TREE`).
  - `K`: Alterna para as **Ascendencias** (`ASC`).
  - `B`: Alterna para o **Livro de Habilidades** (`SKILL` / Spellbook).
  - `I`: Abre e fecha o **Inventario / Equipamentos** (`BAG`).

### C. Motor das 32 Habilidades Ativas (`SkillDatabase.ts` & `GameEngine.ts`)
* **Banco de Dados Centralizado (`SkillDatabase.ts`):** 32 habilidades ativas oficiais divididas igualmente entre as 4 classes (Warrior: 8, Mage: 8, Hunter: 8, Rogue: 8), com precisao float estrita para mana, tempos de recarga, cast points e multiplicadores de dano.
* **Geometrias e Mecanicas (`TargetingShape`):**
  - `line_linear`: Projeteis balisticos deterministas e retilineos (`Quick Shot`, `Snipe`, `Firebolt`, `Tumble`).
  - `cone_directional`: Arcos e leques frontais (`Cleave`, `Ground Slam`, `Blade Flurry`, `Split Arrow`).
  - `circle_ground`: Impactos com selecao de cursor no chao (`Leap Slam`, `Flame Pillar`, `Meteor`, `Blink`).
  - `continuous_dot`: Zonas perigosas que causam dano continuo por pulso (`Blizzard`, `Rain of Arrows`).
  - `continuous_self`: Vorticismo e auras que acompanham o heroi (`Whirlwind`).
  - `pbaoe_self`: Explosao radial centrada no heroi (`War Cry`, `Earthquake`, `Frost Nova`, `Fan of Knives`, `Smoke Screen`).
  - `self_buff`: Melhorias defensivas e posturas (`Iron Fortress`, `Arcane Shield`, `Eagle Eye`, `Adrenaline`).
  - `target_unit`: Golpes concentrados em alvo individual ou origem de corrente (`Heavy Strike`, `Chain Lightning`, `Twin Daggers`, `Poison Blade`, `Shadow Step`).
  - `summon_totem`: Estruturas estaticas e armadilhas no solo (`Explosive Trap`, `Ballista`).
  - `summon_minion`: Minion autonomo `Shadow Clone` replicando o modelo humanoide do Rogue.
* **Hierarquia de Renderizacao (Z-Index Layering):**
  - Decals e efeitos de solo sao desenhados abaixo das entidades.
  - Entidades sao desenhadas via profundidade Y-Sorting.
  - Habilidades com a flag `renderAbovePlayer` (Self Buffs e Self AoEs) sao desenhadas estritamente **ACIMA** do sprite do heroi.
  - Projeteis balisticos com rotacoes deterministas via tempo sao desenhados por cima das entidades.
* **Spellbook Dedicado (`activeView = 'spellbook'`):** Tela 1920x1080 com grade 2x4 exibindo todas as 8 habilidades por classe, abas de filtro (`WARRIOR`, `MAGE`, `HUNTER`, `ROGUE`), informacoes completas de MP, dano, status e botoes de equipar direto nos slots 1 a 4 (`[EQUIP 1]`, `[EQUIP 2]`, `[EQUIP 3]`, `[EQUIP 4]`).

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
    - **Ícone de Habilidades e Grimório (`skills.png`):** Normal (`srcY = 0`), hover/ativo (`srcY = 32`) com aura dourada ao passar o mouse ou com a janela de Spellbook aberta.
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
      - **Sem necessidade de equipamentos ou inventário próprio:** O ajudante escala seu dano (contido em 10% a 15% do DPS do herói) e sobrevivência dinamicamente com base no nível e atributos do jogador, operando estritamente como suporte funcional sem roubar o protagonismo.
      - **3 Arquétipos de Suporte Carismáticos com Auras e Habilidades Ativas:**
        1. *O Velho Guardião (Frontline):* Humano idoso e veterano rabugento que reclama constantemente das dores nas costas e do peso da armadura. Frontline melee com escudo enferrujado. Projeta a **Aura de Baluarte** constante concedendo **+6.0% de Armadura** e **+0.8% de HP/s** de regeneração de vida ao jogador (raio de 240px). Possui a habilidade ativa **Taunt / Provocação** (cooldown de 18.0s) que força monstros em raio de 160px a focarem nele por 2.5s.
        2. *O Cão Artilheiro (Meia Distância):* Cachorro falante e simpático carregando uma torreta mecânica montada nas costas (*turret*). Atacante à meia distância (120px a 160px), projeta a **Aura de Mira Tática** constante concedendo **+5.0% de Velocidade de Ataque** e **+3.0% de Chance de Acerto Crítico** ao jogador (raio de 260px). Possui a habilidade ativa **Rajada Supressora** (cooldown de 12.0s) disparando estilhaços perfurantes em cone que aplicam Vulnerabilidade (-5.0% de resistência a dano) por 3.5s (sem knockback).
        3. *O Mago Anão (Suporte Arcana):* Anão erudito e sabichão que se gaba de conhecer todos os segredos cósmicos. Orbita o herói (60px a 90px), projetando a **Aura de Confluência Arcana** constante concedendo **+1.5 MP/s** de regeneração acelerada de Mana e **-5.0% no custo de Mana** de habilidades (raio de 260px). Possui a habilidade ativa **Pulso Criostático** (cooldown de 16.0s) que congela monstros próximos por 1.2s e aplica 25.0% de lentidão por mais 2.0s.
      - **Integração Técnica:**
        - Entidade renderizada através do buffer de **Y-sorting** do [GameEngine.ts](file:///c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/GameEngine.ts) para sobreposição perfeita de profundidade.
        - Loop de atualização com zero alocações de memória por tick e cálculos em float precision.
        - Gerenciamento, contratação e manutenção por Gold no hub da cidade através do NPC *Capitão Vance* (`[TASK-02]`).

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
        1. **Act Fast Travel / Teleporte Direto por Ato (Coluna Esquerda):**
           - 3 botões dedicados de teleporte rápido (`ACT 1: OAKHAVEN TOWN` -> `act1_stage1`, `ACT 2: PORT OF SHADOWS` -> `act2_stage1`, `ACT 3: IRON BASTION` -> `act3_stage1`).
           - Altura de 38px, moldura 9-slice interativa com efeito hover e status/badge `CURRENT` em verde esmeralda com indicador circular para o Ato em que o jogador se encontra.
           - Ao clicar, reproduz `ui_click`, aciona o método `travelToZone(zoneId)` com suporte a troca automática de Ato e desbloqueio do waypoint de hub, alternando a visão para `'game'` e executando a tela de transição/carregamento suave (`isLoadingScreen`).
           - Estrutura estática `ACT_WARP_TARGETS` e precisão float garantindo zero-allocation no ciclo de desenho e clique.
        2. **Switch Hero Class (Coluna Direita):** 4 botões compactos (`WARRIOR`, `MAGE`, `HUNTER`, `ROGUE`) com indicador `ACTIVE` em verde para alternância de classe em tempo de execução.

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
      - **Catálogo de Mercadorias:** 6 equipamentos de combate à venda gerados proceduralmente e escalados pelo nível do Ato com precisão float (poções de vida e mana foram desativadas da loja e não são vendidas).
      - **Cards de Produto:** Cada item possui miniatura, indicador de raridade, tipo, iLvl, custo em Gold e botão de compra `BUY` (verde se puder pagar, vermelho `NO GOLD` se insuficiente).
      - **Restock Progressivo:** Botão com custo dinâmico de renovação (`RESTOCK (XG)`), escalado por Ato (`75G * act`) com multiplicação exponencial (`1.35^shopRestockCount`) a cada uso consecutivo para prevenir rerolls infinitos e atuar como sink real de Gold, resetando ao mudar de zona.
      - **Sistema de Venda Dinâmica:** O jogador pode arrastar qualquer item da mochila para dentro do modal do mercador para vendê-lo por Gold calculado dinamicamente com base no nível, raridade e quantidade de afixos.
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

48. **Ecossistema de Subagents Especializados por Sistema:**
    - Criada a definição formal e instrução dos 12 subagents especialistas para Myriad Tales:
      1. `combat_specialist`: Rotação de combate, habilidades ativas (1 a 4), cooldowns, afinidades elementais e auto-combat.
      2. `passive_tree_architect`: Constelações, nós estelares, keystones, árvore de talentos e agregação de atributos.
      3. `ascendancy_engineer`: 12 subclasses de Ascendência, especialização dupla e balanceamento de arquétipos.
      4. `world_coordinator`: Mapas mundi (Atos 1, 2, 3), waypoints, controle de ondas de monstros e telas de carregamento.
      5. `town_npc_handler`: Hubs seguros de cidades, posicionamento de NPCs, proximidade `[F] INTERACT` e diálogos.
      6. `loot_merchant_broker`: Geração procedural de itens, tabelas de afixos, catálogo do Shopkeeper e compra/venda por Gold.
      7. `forge_master`: Forja e Ferreiro (`Blacksmith`), refino, melhoria de equipamentos e mecânica *Taint Forge*.
      8. `companion_ranger`: Capitão Vance, ajudantes/pets recrutáveis, IA de suporte e auras.
      9. `ui_hud_designer`: Canvas UI, barras superiores, ornatos 9-slice, HUD de vitais e hotbars inferiores.
      10. `inventory_master`: Mochila, drag-and-drop, ordenação por raridade, favoritos, slots de armadura e lixeira.
      11. `settings_engine_lab`: Tela de configurações dedicada (GRAPHICS, AUDIO, DEVTOOLS), clamping de câmera e limites de viewport.
      12. `sprite_texture_artist`: Spritesheets 16-bit, retratos PNG de NPCs, ícones de consumíveis e Sprite Studio.
      13. `audio_composer`: Web Audio API, sintetizadores procedurais 16-bit, mixagem de SFX e trilhas sonoras por Ato.
      14. `save_persistence_guard`: Gerenciador SaveManager (LocalStorage), auto-save periódico e garantia de integridade de progresso.

49. **Arquitetura do Ferreiro, Refino e Taint Forge (Crafting & Gold Sinks):**
    - **Aproveitamento da Área Central do Inventário (Layout 3 Colunas em 1080p):**
      - Ao abrir o Ferreiro Durgan na cidade (ou via botão `FORGE`), o modal rúnico central de `960x880` px (`x: 440` a `1400`, `y: 70` a `950`) é ativado, mantendo o *Character Vitals* à esquerda (`x: 25` a `425`) e o *Paperdoll/Satchel* à direita (`x: 1420` a `1895`).
      - Navegação interna por 3 abas no topo do modal: `REFINE` (aprimoramento de nível), `SALVAGE` (desmontagem em insumos) e `TAINT FORGE` (fusão/corrupção arriscada).
    - **Sistema de Desmontagem (Salvage & Insumos de Reciclagem):**
      - O jogador pode destruir equipamentos indesejados para obter 4 insumos de forja essenciais escalados por raridade: `Iron Scraps` (itens Normais), `Arcane Dust` (itens Mágicos), `Forged Ingot` (itens Raros) e `Void Core` (itens Únicos).
      - **Taxa de Mão de Obra Substancial:** Normal `25 + (ilvl * 5)G`, Magic `60 + (ilvl * 12)G`, Rare `150 + (ilvl * 30)G`, Unique `400 + (ilvl * 80)G`.
      - Trava de proteção absoluta: equipamentos favoritados com estrelinha dourada (`isLocked`) são bloqueados contra desmontagem acidental.
    - **Sistema de Refino (+1 a +10):**
      - **Bônus Controlado:** Cada nível de refino concede exatamente **+1.5%** sobre os atributos base da peça (+15.0% total no nível +10).
      - **Curva de Probabilidade e Custos Calibrados de Gold:**
        - Níveis Seguros: `+1` (100.0%, `50 + ilvl*25G`), `+2` (90.0%, `120 + ilvl*50G`), `+3` (80.0%, `250 + ilvl*100G`), `+4` (70.0%, `500 + ilvl*180G`). Falhas consomem ouro e materiais, mantendo o nível intacto.
        - Níveis de Alto Risco (Salto de -20.0% e Custos Massivos): `+5` (50.0%, `1.200 + ilvl*350G`), `+6` (30.0%, `2.500 + ilvl*600G`), `+7` (18.0%, `5.000 + ilvl*1.000G`), `+8` (10.0%, `10.000 + ilvl*1.800G`), `+9` (5.0%, `20.000 + ilvl*3.200G`), `+10` (2.0%, `45.000 + ilvl*6.000G`).
        - **Penalidade Estrita na Faixa de Risco:** 100.0% de regressão garantida (-1 nível) a cada falha a partir do +5, consolidando o refino como o principal sumidouro contínuo de Gold e insumos raros no jogo.
    - **Taint Forge (Mecânica de Risco vs Recompensa no Endgame):**
      - Sacrifício de 1 item alvo + 1 item Único (ou Void Core) com taxa monumental de serviço: `25.000 + (ilvl * 1.500) Gold`.
      - 4 resultados possíveis com distribuição de risco invertida: 10.0% de Despertar Eldritch (Jackpot raro com 5º afixo corrompido de grande impacto), 25.0% de Mutação Retorcida (rerrola afixo e trava novos refinos), 30.0% de Estase Corrompida (item *bricked*, perde afixo e trava) e 35.0% de Desintegração Total em cinzas amaldiçoadas (`Eldritch Ash`, destruição permanente do item).

50. **Sistema de Tiers de Monstros, Afixos Dinâmicos e Escalonamento Não-Linear por Ato (`GameEngine.ts`):**
    - **Hierarquia de Tiers de Inimigos:**
      - *Comuns (Normais):* Inimigos de preenchimento de horda, sem resistência a CC (`ccTenacity = 0.0`), knockback integral.
      - *Campeões (Azuis):* Matilhas coordenadas de 3 unidades com afixo compartilhado, anel azul nos pés (`rgba(59, 130, 246, 0.22)`), barra azulada, +80% HP, +30% Dano, 30% resistência a CC e 40% redução de knockback.
      - *Elites (Amarelos / Raros):* Líderes solitários de alta ameaça com aura dourada pulsante nos pés (`rgba(234, 179, 8, 0.28)`), barra dourada, 4.0x HP, +60% Dano, 2 afixos aleatórios, 60% resistência a CC e imunidade total a knockback.
      - *Mini-Chefes de Zona:* Conjurados pelo threshold oculto de abates (`zoneKillCount >= zoneKillsRequired`), aura roxa/magenta (`rgba(168, 85, 247, 0.28)`), 10.0x HP, +100% Dano, 2 afixos garantidos, 80% tenacidade a CC e imunidade a knockback.
      - *Chefes de Ato (Blood Overlord, Gorgoroth, Ignis Bloodreaper):* 30x a 50x HP, escala visual de 2.2x, aura profunda de sangue (`rgba(220, 38, 38, 0.35)`), barra de Stagger/Posture (acumula impacto de golpes do jogador até 100 pontos, atordoando o chefe por 3.5s), transições de fases aos 75%, 50% e 25% de vida com summons de lacaios e barra superior de vida widescreen (`midX - 240`, altura 20px) no HUD com porcentagem e medidor de Stagger.
    - **Catálogo de Afixos Dinâmicos (Zero-Allocation Pool):**
      - *Vampírico (`vampiric`):* Converte 25.0% do dano aplicado ao jogador em cura direta para o monstro com float text verde (`+X`).
      - *Volátil (`volatile`):* Ao morrer, projeta um círculo vermelho telegrafado no chão (`radius = 95px`) com anel tracejado por 1.2s, detonando em explosão de área com áudio e dano mitigável por armadura.
      - *Barreira Elemental (`barrier`):* Escudo de energia absorvendo até 40.0% da vida máxima do monstro com barra de sobreposição ciano (`#38bdf8`), recarregando gradualmente após 5.0s sem sofrer dano.
      - *Prisão Ártica (`frostbind`):* Golpes aplicam status *Chilled* no jogador por 2.5s, reduzindo velocidade de locomoção e ataque em 35.0% com círculo gélido aos pés do herói.
      - *Espinhos (`thorns`):* Reflete 12.0% do dano direto recebido como dano físico de volta ao herói, mitigável pela armadura do jogador.
      - *Teleporte Tático (`blink`):* Monstro realiza blink evasivo para trás ao cair abaixo de 50% de HP ou sofrer dano concentrado (cooldown 7.5s).
    - **Curvas Matemáticas de Escalonamento por Nível de Área (`zoneLevel` de 1 a 50):**
      - `HP(lvl) = BaseHP * (1.0 + 0.18 * lvl)^1.35`
      - `Dmg(lvl) = BaseDmg * (1.0 + 0.12 * lvl)^1.20`
      - `Armor(lvl) = BaseArmor * (1.0 + 0.15 * lvl)`
      - Mitigação de dano por Armadura do monstro: `Math.min(0.70, Armor / (Armor + 150.0 + 10.0 * zoneLevel))`.
      - Benchmarks por Ato:
        - Ato 1 (Níveis 1-10): 120 a 350 HP, Dano 15 a 45 (densidade de 16 monstros por zona: 12 comuns, 1 pack de campeões, 1 elite).
        - Ato 2 (Níveis 12-28): 650 a 2.800 HP, Dano 80 a 210 (densidade de 26 monstros por zona: 18 comuns, 2 packs de campeões, 2 elites).
        - Ato 3 (Níveis 30-50): 3.800 a 14.000 HP, Dano 280 a 750 (densidade de 38 monstros por zona: 26 comuns, 3 packs de campeões, 3 elites).
    - **Loot e Recompensas Escaladas por Tier:**
      - Comuns: 28% drop rate (Normal/Mágico).
      - Campeões: 65% drop rate (Mágico/Raro) com bônus de 2.0x XP e 2.2x Gold.
      - Elites: 100% drop rate (Raro garantido) com bônus de 4.5x XP e 5.0x Gold.
      - Mini-Chefes: Raro garantido + 35% chance de Único com 10.0x XP e 12.0x Gold.
      - Chefes de Ato: Único garantido com 25.0x XP e 30.0x Gold.

51. **Sprites Oficiais de Materiais de Forja e Desmontagem (`public/textures/items/materials/`):**
    - **Resolucao e Estilo Visual:** Sprites de 32x32 pixels em Pixel Art 16-bit com paletas limpas, iluminacao especular e zero blur de anti-aliasing.
    - **Insumos Criados:**
      1. `iron_scraps.png`: Fragmentos de ferro cinza retorcido com rebites escuros, fratura diagonal com oxidacao/ferrugem, gancho de aco curvo e porca sextavada.
      2. `arcane_dust.png`: Bolsa de veludo azul-marinho com amarra dourada derramando monte de cristais azuis cintilantes e estrelas estelares azuis e brancas subindo em aspiral.
      3. `forged_ingot.png`: Barra isometrica de ouro reluzente com chanfros luminosos, ranhura entalhada de bigorna/martelo e brilho especular em diamante de 4 pontas.
      4. `void_core.png`: Singularidade cosmica escura cercada por anel de acrecao orbital inclinado e nucleo de energia magenta pulsante com flares e poeira estelar.
    - **Script Gerador Reprodutivel:** Implementado em `scripts/generate_material_sprites.js` utilizando buffers PNG nativos e zlib, permitindo ao time de arte inspecionar, ajustar e reexportar os arquivos sob demanda.

52. **Arquitetura do Spellbook & Sistema de Habilidades Ativas (`TASK-03`):**
    - **Acesso Duplo Conectado:** Abertura centralizada comutável via tecla de atalho `S` ou pelo botão temático `SKILL` no Utility Hub inferior direito (`public/textures/icons/actions/skills.png` em 32x64 normal/hover, gerado via `scripts/generate_skills_icon.js`).
    - **Liberdade Total de Customização:** O jogador possui autonomia irrestrita para alocar qualquer uma de suas habilidades desbloqueadas em qualquer um dos slots `1`, `2`, `3` ou `4` da hotbar inferior, permitindo builds customizadas.
    - **Desbloqueio Progressivo por Marcos de Nível:** Habilidades são desbloqueadas gradualmente nos níveis 1, 4, 7, 10, 13, 16 e 20. Habilidades trancadas exibem overlay escurecido com selo `REQUIRES LEVEL X`.
    - **Catálogo de 32 Habilidades (8 por Classe):**
      - *Warrior:* Heavy Strike (Nv 1), Cleave (Nv 1), Leap Slam (Nv 4), Ground Slam (Nv 7), War Cry (Nv 10), Whirlwind (Nv 13), Iron Skin (Nv 16), Earthquake (Nv 20).
      - *Mage:* Firebolt (Nv 1), Frost Nova (Nv 1), Blink (Nv 4), Chain Lightning (Nv 7), Arcane Shield (Nv 10), Flame Pillar (Nv 13), Blizzard (Nv 16), Meteor (Nv 20).
      - *Hunter:* Quick Shot (Nv 1), Split Arrow (Nv 1), Tumble (Nv 4), Explosive Trap (Nv 7), Rain of Arrows (Nv 10), Eagle Eye (Nv 13), Snipe (Nv 16), Ballista Placement (Nv 20).
      - *Rogue:* Twin Daggers (Nv 1), Poison Blade (Nv 1), Shadow Step (Nv 4), Fan of Knives (Nv 7), Smoke Screen (Nv 10), Adrenaline Rush (Nv 13), Blade Flurry (Nv 16), Shadow Clone (Nv 20).

53. **Sistema do Ferreiro & Forja Runic-Eldritch (`TASK-02` - Durgan, Runic Blacksmith):**
    - **Modal Central Runic (960x880px):** Renderizado no centro do canvas 1920x1080 (`x: 440 a 1400`, `y: 70 a 950`), harmonizado perfeitamente com os paineis laterais *Character Vitals* (esquerda) e *Paperdoll/Satchel* (direita).
    - **Navegacao em 3 Abas Simplificadas:** Abas `REFINE`, `SALVAGE` e `TAINT` posicionadas logo abaixo do divisor do cabecalho (`tabY = modalY + 130`), eliminando a barra redundante de materiais superiores.
    - **Slots Sobrios sem Brilho no Vazio:** Slots receptores de itens mantem moldura `panelFrame9-Slice` neutra quando desocupados, ativando hover apenas quando possuem item inserido para remocao.
    - **Botoes de Acao no Canto Inferior Direito:** Botoes de acao de cada aba (`REFINE EQUIPMENT`, `DISMANTLE ITEM`, `COMMENCE ELDRITCH RITUAL`) alinhados com precisao matematica a borda inferior direita (`rightX + rightW - btnW`, `innerY + 440`).
    - **Mecanicas Consolidadas:**
      - *Refine (+1 a +10):* Slot de aprimoramento de armamentos com analiticos de probabilidade, custos progressivos em Gold e ligas, e risco estrito: tiers +1 a +4 sao 100% seguros contra regressao; tiers +5 a +10 possuem risco de regressao imediata (-1 nivel em caso de falha). Bonus de +1.5% nos atributos base por nivel (+15.0% no teto masterwork +10) integrado diretamente no motor de calculo `recalculateStats()`.
      - *Salvage (Dismantle):* Desmontagem de equipamentos individuais com exibicao exata dos rendimentos por raridade e taxa de servico em Gold. Removidos os botoes redundantes de lote. Trava de seguranca para itens favoritados (`isLocked`).
      - *Taint (Corruption Altar):* Sistema de aposta endgame consumindo item alvo + reliquia Unica de sacrificio + Void Core + 25.000G com 4 resultados: 10.0% Despertar Eldritch (Jackpot raro com +5º afixo corrompido), 25.0% Mutacao Retorcida (rerrola afixo e trava refino), 30.0% Estase Corrompida / Brick (perde afixo e trava), 35.0% Desintegracao Total em cinzas amaldicoadas (destruicao permanente do item).
    - **Interacao Completa e Seguranca de Itens:** Suporte total a arrastar itens da mochila para o modal da forja, ejecao imediata de itens com clique no socket ou botao de remocao, e recolhimento automatico seguro de todos os itens em slots da forja de volta para a mochila ao fechar a interface (`Escape` ou botao `X`). Menu de contexto com opcoes de bloquear/desbloquear favorito (`star_favorite`) e atalho 'Place in Forge'. Protecao ativa impedindo venda de itens favoritos ou descarte na lixeira. Badges de nivel de refino `+N` e estrela de favorito nos slots do paperdoll e mochila. Tooltips estendidas com escala de refino (+1.5%/nivel), tags [MASTERWORK], [TAINTED], [CORRUPTED BRICK] e [FAVORITE / LOCKED]. Zero-allocation rigoroso nos loops de renderizacao.

54. **Substituicao Visual de Auras no Chao por Caveirinhas de Raridade na Barra de Vida (`GameEngine.ts`):**
    - **Despoluicao da Arena:** Remocao integral dos aneis/elipses de aura coloridos que eram desenhados sob os pes dos monstros no chao (`x: m.x, y: m.y + 14..24 * scale`), eliminando a poluicao visual no piso da arena.
    - **Icones de Caveira de Raridade (16x16 Pixel Art):** Criacao e carregamento de 4 sprites dedicados em `public/textures/icons/rarity/` (`skull_champion.png`, `skull_elite.png`, `skull_miniboss.png`, `skull_boss.png`) com paletas tematicas calibradas (Azul Cobalto, Dourado Reluzente, Roxo Arcano e Carmesim Sombrio) com olhos brilhantes e dentes destacados, gerados via `scripts/generate_rarity_skulls.js`.
    - **Ancoragem na Barra de Vida do Inimigo:** O icone de caveira (12x12 para Campeoes e Elites; 14x14 para Minibosses e Chefes) e renderizado de forma nitida alinhado a esquerda logo abaixo da barra de vida do monstro (`m.x - barW / 2`, `barY + barH + 2` ou `barY + barH + 6` no Boss), garantindo leitura instantanea da ameaca com zero-allocation e precisao float.

55. **Sistema de Atributos Implicitos de Base e Calibracao de Drops (`ItemGenerator.ts` & `GameEngine.ts`):**
    - **Remocao Temporaria de Drops Unique:** A raridade Unique foi desativada dos drops aleatorios de monstros e de chefes/minibosses, redirecionando o drop de chefes para pecas Raras garantidas. As chances de drop procedural foram redistribuidas para Raro (25%), Magico (45%) e Normal (30%).
    - **Atributos Implicitos de Base (`ItemImplicit`):** Cada peca de equipamento agora possui um atributo base intrinseco herdado de sua base (`items.json`) e escalado com o nível do item (`ilvl`). Equipamentos normais (brancos) passam a ter e exibir atributos reais (Vida, Armadura, Dano Fisico, Bloqueio, Esquiva, Atributos).
    - **Exibicao no Tooltip de Equipamentos (`drawItemTooltip`):** O modificador implicito e destacado com cor ciano suave (`#38bdf8`) logo abaixo do divisor runico (`+X Stat (Implicit)`), replicando o padrao consagrado de ARPGs classicos.

56. **Layout em Duas Linhas para Classe e Ascendencias no Painel de Vitais (`GameEngine.ts`):**
    - **Eliminacao de Overflow de Texto:** O texto longo que antes concatenava classe e ascendencias duplas em uma unica linha estreita (`WARRIOR • JUGGERNAUT / BLOODWEAVER`) foi fracionado em duas linhas centralizadas com respiro visual equilibrado.
    - **Linha 1 (Classe Principal):** Exibida de forma destacada em dourado (`#fef08a`, fonte 8.5px) centralizada no painel (`vPanelX + vPanelW / 2`, `vPanelY + 89`).
    - **Linha 2 (Especializacoes de Ascendencia):** Exibida logo abaixo em azul celestial suave (`#93c5fd`, fonte 7px) centralizada, separando multiplas ascendencias por ponto runico (`•`), ou exibindo `[NO ASCENDANCY]` em tom neutro (`#64748b`, fonte 6.5px) caso nenhuma esteja alocada.
    - **Ampliamento de Altura e Clamping:** Altura do painel `vPanelH` ajustada de 112px para 124px com padding inferior de 17px, garantindo que o texto nunca encoste na moldura ornamental 9-slice. As coordenadas de clique de arena (`isOverVitalsMini`) foram estendidas para `mouseY <= 198` para proteger o painel contra comandos de movimentacao indevidos.
    - **Zero-Allocation Rigoroso:** Removidos `.map()`, `.filter()` e `.join()` do loop de desenho, substituindo-os por iteracao direta e concatenacao de strings sem alocacao de arrays temporarios.

57. **Biblioteca Completa de Icones de Debuff (`public/textures/icons/debuffs/`):**
    - **Resolucao e Estilo Visual:** Sprites de 18x18 pixels em Pixel Art 16-bit com contornos escuros limpos, fundo transparente e sem blur de anti-aliasing, otimizados para renderizacao nitida no HUD e barras de status do jogador.
    - **Catalogo de 7 Efeitos Negativos de ARPG:**
      1. `debuff_chill.png`: Floco de neve cristalino de 8 pontas em tons gelidos reluzentes (`#38bdf8`, `#7dd3fc`, `#e0f2fe`, `#ffffff`) com contorno sutil carmesim (`#300a0e`).
      2. `debuff_bleed.png`: Gota de sangue carmesim com corte diagonal de laceracao profunda e gota secundaria escorrendo (`#ef4444`, `#b91c1c`, `#fca5a5`, `#ffffff`).
      3. `debuff_poison.png`: Gota bulbosa de veneno caustico esmeralda com bolhas acidas flutuantes e brilho toxico (`#22c55e`, `#14532d`, `#4ade80`, `#86efac`).
      4. `debuff_burn.png`: Labaredas ardentes vivas de tres linguas em gradiente de fogo alaranjado com nucleo superaquecido branco/amarelo (`#f97316`, `#ea580c`, `#facc15`).
      5. `debuff_shock.png`: Relampago eletrico ziguezagueante bifurcado em azul e amarelo eletrico com faiscas angulares (`#38bdf8`, `#facc15`, `#1d4ed8`, `#ffffff`).
      6. `debuff_stun.png`: Espiral runica orbital giratoria em tons dourados reluzentes de atordoamento e daze (`#fef08a`, `#eab308`, `#ca8a04`, `#854d0e`).
      7. `debuff_curse.png`: Olho espectral em fenda com pupila profana em tons de roxo arcano e magenta sombrio de vulnerabilidade (`#c084fc`, `#9333ea`, `#581c87`, `#ffffff`).
    - **Script Gerador Reprodutivel:** Implementado em `scripts/generate_debuff_icons.js` com geracao direta de buffers PNG e zlib nativo.

58. **Mockup de Teste Funcional do Sistema de Habilidades Ativas e Spellbook (`TASK-03` - `GameEngine.ts`):**
    - **Catálogo Expandido de 32 Habilidades:**
      - 8 habilidades para cada uma das 4 classes (Warrior, Mage, Hunter, Rogue), totalizando 32 habilidades estruturadas na constante `SPELLBOOK_SKILLS`.
      - Indexação em mapa de busca rápida em tempo O(1) `ALL_SKILLS_MAP` (sem alocações dinâmicas de arrays no loop de gameplay).
      - Cada habilidade contém atributos detalhados: `id`, `name`, `desc`, `levelReq`, `manaCost`, `cooldown`, `dmgMultiplier`, `type` (`physical`, `fire`, `cold`, `lightning`, `chaos`, `holy`), `icon` e efeitos secundários de status (`statusEffect`, `burn`, `bleed`, `chill`, `stun`, `poison`).
    - **Estado e Alocação Dinâmica de Slots de Habilidade:**
      - O estado do jogador gerencia `playerEquippedSkills: string[]` com 4 posições (slots 0 a 3) e `skillCooldowns: [number, number, number, number]` com precisão de ponto flutuante.
      - Inicialização de habilidades padrão por classe com `getDefaultSkillsForClass(classId)`.
      - Troca de classe via DevTools ou reset do herói atualiza dinamicamente as 4 habilidades equipadas e zera os tempos de recarga.
    - **Interface Interativa do Spellbook (`drawSpellbookScreen`):**
      - Grid de 8 cartões organizados em 2 linhas x 4 colunas (`colW = 458px`, `cardH = 446px`, `gap = 16px`).
      - Cada cartão exibe: badge de tipo de dano colorido, custos de mana, tempos de recarga, multiplicadores de dano escalados pelo nível atual, status aplicados e descrição de combate.
      - Habilidades com nível superior ao do jogador exibem overlay escurecido com selo `REQUIRES LEVEL X`.
      - 4 botões diretos de equipar (`[SLOT 1]`, `[SLOT 2]`, `[SLOT 3]`, `[SLOT 4]`) com detecção de clique em `handleSpellbookMouseDown()`.
      - Quando uma habilidade já está alocada em um slot, o botão correspondente é destacado com fundo dourado e texto `[S{slot+1} ACTIVE]`.
    - **Mecânica de Conjuração em Combate (`castSkill`):**
      - Disparo via teclado (teclas `1`, `2`, `3`, `4`), cliques diretos nos sockets da hotbar inferior, ou através do sistema de combate automático (`autoCombat`) quando monstros estão no raio de engajamento (160px).
      - Validação estrita de mana suficiente e cooldown zerado (`skillCooldowns[slotIndex] <= 0`).
      - Dedução imediata de mana e aplicação do cooldown float.
      - Cálculo de dano com multiplicador da habilidade, mitigação de barreira do alvo, suporte a morte do monstro com drop de loot, concessão de XP e somas de Gold.
      - Disparo de animação de ataque corporal ou arremesso de projétil sonoro.
    - **Renderização da Hotbar Inferior e Cooldowns:**
      - Hotbar renderiza o nome abreviado da skill equipada com cor característica de sua afinidade elemental.
      - Durante o cooldown, um overlay semitransparente escuro cobre o socket com contador numérico formatado (`cd.toFixed(1)s`).
      - No método `update(dt)`, todos os 4 cooldowns são decrementados com precisão float contínua (`Math.max(0.0, cd - dt)`), garantindo zero garbage collection.

59. **Spritesheet da Habilidade Heavy Strike (`public/assets/skills/warrior/heavy_strike.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels contendo 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, contornos bem delineados em cinza escuro/preto, paleta balanceada de impacto cinético (amarelo/dourado brilhante `#fef08a` / `#facc15`, laranja de atrito `#ea580c`, tons de rocha terrosa `#78716c` / `#44403c` e partículas de fumaça cinza `#94a3b8` / `#cbd5e1`).
    - **Progressão dos 6 Frames:**
      - *Frame 0 (x: 0..63):* Windup com arco cinético curvo de corte cortando o ar diagonalmente.
      - *Frame 1 (x: 64..127):* Ponto máximo de impacto da lâmina com flash luminoso em estrela de 4 pontas e feixes radiais penetrantes.
      - *Frame 2 (x: 128..191):* Detonação e choque no solo abrindo fissuras pontiagudas e projetando os primeiros fragmentos e pedregulhos ejetados.
      - *Frame 3 (x: 192..255):* Onda de choque circular radial em expansão rápida (raio ~25px) e espalhamento de rochas em arcos parabólicos.
      - *Frame 4 (x: 256..319):* Onda de choque segmentada em dissipação gradual, desaceleração das rochas e primeiras nuvens de poeira.
      - *Frame 5 (x: 320..383):* Assentamento completo das pedras no chão, desvanecimento das fumaças e partículas de poeira residual.
    - **Script Gerador Reprodutível:** Criado em `scripts/generate_skill_heavy_strike.js`, executável via Node.js sem dependências externas adicionais, gravando simultaneamente em `public/assets/skills/warrior/heavy_strike.png` e espelhando em `public/textures/skills/warrior/heavy_strike.png` para organização consistente de texturas.

60. **Spritesheet da Habilidade Cleave (`public/assets/skills/warrior/cleave.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, contornos bem delineados em azul-ardósia escuro (`#0f172a`), paleta com núcleo branco puro (`#ffffff`), camadas cinéticas em dourado brilhante (`#fef08a` / `#facc15`), aço reluzente (`#f1f5f9` / `#cbd5e1`), ondas de ar comprimido e faíscas incandescentes em leque (`#f97316` / `#ea580c` / `#b91c1c`).
    - **Geometria Frontal (180° AOE Arc):** Ancorada em `(cx: 18, cy: 32)` com raio `R = 28..32`, projetando o semicírculo de corte de `-PI/2` (-90°, apontando para cima) a `+PI/2` (+90°, apontando para baixo) com ápice frontal voltado para a direita (`+X`).
    - **Progressão dos 6 Frames:**
      - *Frame 0 (x: 0..63):* Início da clivagem (windup rápido). Lâmina afunilada em foice cobrindo de -85° a -22°, brilho estelar na ponta cortante e primeiras faíscas de atrito metálico.
      - *Frame 1 (x: 64..127):* Aceleração supersônica cobrindo ~130 graus (de -90° a +40°), rastro duplo com estiramento secundário de vácuo, contorno dourado reluzente e ejeção tangencial de faíscas em arco.
      - *Frame 2 (x: 128..191):* Apogeu do golpe cobrindo os 180 graus frontais completos de corte (-90° a +90°). Espessura máxima de lâmina no ápice frontal (`x ≈ 48, y = 32`), flash de impacto em estrela de 4 pontas, onda de choque destacada à frente e leque frontal de faíscas incandescentes.
      - *Frame 3 (x: 192..255):* Desprendimento do vácuo cinemático em avanço frontal (`R ≈ 32..36`), fragmentação em ondas de ar cortante e faíscas térmicas em resfriamento.
      - *Frame 4 (x: 256..319):* Onda de choque segmentada em lamelas tracejadas de vento desacelerando e faíscas reduzidas a pequenas brasas alaranjadas.
      - *Frame 5 (x: 320..383):* Assentamento final de ar residual e micro-partículas dissipando suavemente para transparência total.
    - **Script Gerador Reprodutível:** Criado em `scripts/generate_skill_cleave.js`, executável via Node.js nativo sem dependências externas adicionais, gravando em `public/assets/skills/warrior/cleave.png` e espelhando em `public/textures/skills/warrior/cleave.png`.

61. **Spritesheet da Habilidade Leap Slam (`public/assets/skills/warrior/leap_slam.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, contornos de pedra escura (`#1c1917` / `#44403c`), paleta com núcleo branco de impacto (`#ffffff`), energia radiante e estrelas de atordoamento/stun em dourado cintilante (`#fef08a` / `#facc15`), tons rochosos acinzentados (`#78716c` / `#a8a29e`), e nuvens de poeira expansivas (`#cbd5e1` / `#94a3b8` / `#475569`).
    - **Geometria Radial e Isométrica (Ground Circle AoE):** Ancorada centralmente no ponto de aterrisagem `(cx: 32, cy: 36)` cobrindo a área circular completa de 360 graus com expansão radial concussiva até `raio ≈ 26..30px` (diâmetro ~52..60px no ápice).
    - **Progressão dos 6 Frames:**
      - *Frame 0 (x: 0..63):* Impacto inicial no solo. Vetores verticais de força cinética descendente, flash central em estrela de 4 pontas e primeiras fissuras radiais partindo o solo.
      - *Frame 1 (x: 64..127):* Detonação da cratera com expansão da onda concussiva circular inicial (raio ~16px), ejeção balística de rochas e blocos de pedra para cima, e expansão de fissuras profundas.
      - *Frame 2 (x: 128..191):* Apogeu da onda de choque de atordoamento (raio ~26px) com estrelas de stun e daze orbitando a borda em 8 direções, rochas no topo de altitude em suspensão e cogumelos de poeira espessa na base.
      - *Frame 3 (x: 192..255):* Deslocamento e quebra da onda de choque em anel tracejado em expansão (raio ~30px), retorno descendente dos pedregulhos e nuvens de poeira espalhando-se para fora.
      - *Frame 4 (x: 256..319):* Fragmentos de rocha colidindo no chão e se partindo em cascalho/entulho, anel de fumaça cinzenta rolando pelo piso e fissuras residuais escuras.
      - *Frame 5 (x: 320..383):* Assentamento final dos detritos e dissipação suave dos vapores e poeira residual para transparência total.
    - **Script Gerador Reprodutível:** Criado em `scripts/generate_skill_leap_slam.js`, executável via Node.js nativo sem dependências externas adicionais, gravando em `public/assets/skills/warrior/leap_slam.png` e espelhando em `public/textures/skills/warrior/leap_slam.png`.

62. **Spritesheet da Habilidade Ground Slam (`public/assets/skills/warrior/ground_slam.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, contornos de pedra escura (`#1c1917` / `#44403c`), paleta mineral com núcleo branco de impacto (`#ffffff`), energia sísmica e estrelas de atordoamento/stun em dourado reluzente (`#fef08a` / `#facc15`), tons rochosos (`#78716c` / `#d6d3d1`) e vapores de poeira cinzenta (`#cbd5e1` / `#94a3b8` / `#475569`).
    - **Geometria Cônica Frontal (Directional Cone 60° / PI/3):** Ancorada na origem do herói `(ox: 8, oy: 32)` projetando-se para a direita (`+X`) com abertura angular de $-\pi/6$ a $+\pi/6$, atingindo raio frontal de até 50 pixels e dispersão vertical de $y \approx 8$ a $y \approx 56$.
    - **Progressão dos 6 Frames:**
      - *Frame 0 (x: 0..63):* Golpe no solo na origem com flash de impacto em estrela de 4 pontas, vetores de força cinética descendente, abertura inicial de fissuras em leque e broto da primeira estaca rochosa.
      - *Frame 1 (x: 64..127):* Propagação na zona inicial da onda sísmica (raio ~22px) com erupção agressiva das primeiras estacas pontiagudas de rocha, ramificação de fissuras e estrelas de stun.
      - *Frame 2 (x: 128..191):* Avanço para a meia-distância com erupção de espinhos gigantescos de rocha no centro e flancos (altura até 12px), onda de choque concussiva dourada (raio ~38px) e ejeção de lascas de pedra.
      - *Frame 3 (x: 192..255):* Apogeu do cone sísmico de 60 graus atingindo alcance frontal terminal (raio ~50px), colunas maciças de pedra nas bordas do leque, estrelas de stun orbitando o perímetro e densas nuvens de poeira.
      - *Frame 4 (x: 256..319):* Dissipação da onda de choque em lamelas tracejadas no limite frontal (x ~54..60), fratura e desmoronamento dos espinhos de rocha em cascalho e rolamento de poeira.
      - *Frame 5 (x: 320..383):* Assentamento completo das estacas em seixos e pedregulhos no piso, vapores de poeira se dissipando e fissuras residuais escuras atenuadas para transparência total.
    - **Script Gerador Reprodutível:** Criado em `scripts/generate_skill_ground_slam.js`, executável via Node.js nativo sem dependências externas adicionais, gravando em `public/assets/skills/warrior/ground_slam.png` e espelhando em `public/textures/skills/warrior/ground_slam.png`.

63. **Spritesheet da Habilidade War Cry (`public/assets/skills/warrior/war_cry.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, traços e contornos rúnicos nítidos, paleta radiante com núcleo branco puro (`#ffffff`), ouro ancestral (`#fef08a` / `#facc15`), âmbar e laranja de fúria (`#f97316` / `#ea580c`), e fagulhas de fúria carmesim (`#ef4444` / `#9f1239`).
    - **Geometria Centrada no Herói (Self Buff / Stance / +35% Armor / +25% Phys):** Ancorada centralmente na altura do peito `(cx: 32, cy: 30)` com base nos pés `(y: 48)`, emitindo anéis acústicos sonoros ondulados com expansão até `raio ≈ 28..31px`, pilares verticais de luz e égide espectral de proteção.
    - **Progressão dos 6 Frames:**
      - *Frame 0 (x: 0..63):* Brado inicial no peito/garganta com flash central de compressão sônica em estrela de 4 pontas, anel acústico inicial e ativação do círculo de base nos pés.
      - *Frame 1 (x: 64..127):* Detonação da onda sonora ondulada (raio ~18px), pilares verticais de luz dourada ascendente, elevação das primeiras runas ancestrais (lança e cornos) e faíscas de fúria.
      - *Frame 2 (x: 128..191):* Apogeu da explosão acústica (raio ~28px) com 4 runas de batalha reluzentes no topo, silhueta espectral do escudo de égide guerreira se formando ao redor do torso e estrelas cardeais de poder.
      - *Frame 3 (x: 192..255):* Dissipação da onda sônica externa e condensação da barreira protetora em escudo rúnico dourado/âmbar, absorvendo partículas de fúria avermelhadas para dentro do herói.
      - *Frame 4 (x: 256..319):* Postura fortificada ativa com égide reluzente, feixes suaves de aura ascendente e fagulhas de fúria carmesim orbitando os ombros e punhos.
      - *Frame 5 (x: 320..383):* Estado de buff estabilizado com contorno suave de escudo protetor, selo rúnico no peito e círculo decorativo nos pés para transição contínua.
    - **Script Gerador Reprodutível:** Criado em `scripts/generate_skill_war_cry.js`, executável via Node.js nativo sem dependências externas adicionais, gravando em `public/assets/skills/warrior/war_cry.png` e espelhando em `public/textures/skills/warrior/war_cry.png`.

64. **Spritesheet da Habilidade Whirlwind (`public/assets/skills/warrior/whirlwind.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, contornos escuros limpos (`#0f172a`), paleta aerodinâmica com núcleo de corte em branco puro (`#ffffff`), aço reluzente (`#f1f5f9` / `#cbd5e1`), bordas cinéticas em ouro brilhante (`#fef08a` / `#facc15`), e faíscas centrífugas tangenciais (`#f97316` / `#ea580c`).
    - **Geometria Rotacional em 360 Graus (Continuous Self / Radial Slice 160px):** Ancorada centralmente em `(cx: 32, cy: 32)` com passo de rotação angular rigoroso de $60^\circ$ ($\pi/3$) por frame. Lâminas duplas em crescente simétrico opostas a $180^\circ$ cobrindo $130^\circ$ de corte por braço, anel de vórtice interno a raio ~16px e preservação do olho central do furacão para legibilidade contínua do sprite do herói. Loop 100% contínuo e sem interrupção entre o Frame 5 e o Frame 0 ($360^\circ \equiv 0^\circ$).
    - **Progressão dos 6 Frames:**
      - *Frame 0 (x: 0..63):* Início da rotação base (0°). Dupla lâmina de corte em foice oposta (180° entre si), traço duplo de vácuo, anel externo tracejado e faíscas centrífugas.
      - *Frame 1 (x: 64..127):* Avanço rotacional em 60°. Giro horário com vórtice interno secundário a raio ~16px, pontas cortantes com brilho estelar branco puro e ejeção de fagulhas.
      - *Frame 2 (x: 128..191):* Avanço rotacional em 120°. Crista da onda de vácuo impulsionando o aço prateado/dourado e rastro de vento elíptico na base.
      - *Frame 3 (x: 192..255):* Avanço rotacional em 180°. Lâminas cruzam a inversão polar mantendo densidade e aerodinâmica nítidas, com olho central livre preservando a visibilidade do herói.
      - *Frame 4 (x: 256..319):* Avanço rotacional em 240°. Rastro supersônico com estiramento cinético em âmbar/laranja e faíscas tangenciais projetadas para fora.
      - *Frame 5 (x: 320..383):* Avanço rotacional em 300°. Alinhamento final da tempestade de aço conectando perfeitamente de volta ao Frame 0 (360° = 0°) em loop infinito suave.
    - **Script Gerador Reprodutível:** Criado em `scripts/generate_skill_whirlwind.js`, executável via Node.js nativo sem dependências externas adicionais, gravando em `public/assets/skills/warrior/whirlwind.png` e espelhando em `public/textures/skills/warrior/whirlwind.png`.

65. **Spritesheet da Habilidade Iron Fortress (`public/assets/skills/warrior/iron_fortress.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, contornos firmes de aço temperado e ferro forjado (`#0f172a` / `#334155`), lâminas e pavises em cinza prateado (`#f1f5f9` / `#cbd5e1`), cúpula facetada em azul adamantino reluzente (`#e0f2fe` / `#38bdf8`), e partículas de vitalidade e cura em esmeralda/menta (`#86efac` / `#4ade80` / `#22c55e`).
    - **Geometria de Fortaleza Centrada (Self Buff / Stance / -50% DMG / +8% HP/s):** Ancorada centralmente em `(cx: 32, cy: 30)` com base de apoio nos pés `(y: 48)`. Escudos de torre laterais (`x ≈ 18` e `x ≈ 46`) cravando no chão com rebites de aço, cúpula hexagonal adamantina abrangendo até `raio ≈ 25px` e onda de pulso de regeneração com cruzes médicas estilizadas (`+`).
    - **Progressão dos 6 Frames:**
      - *Frame 0 (x: 0..63):* Queda e impacto de pesadas placas de aço/ferro encravando no solo nas laterais dos pés (y: 46), faíscas de colisão e centelha inicial de vitalidade esmeralda no peito.
      - *Frame 1 (x: 64..127):* Trancamento dos escudos de torre (pavises) com rebites reluzentes, início da projeção da cúpula hexagonal adamantina e anel inicial de pulso regenerativo esmeralda/dourado.
      - *Frame 2 (x: 128..191):* Apogeu da fortaleza adamantina com cúpula facetada completa (raio ~25px), barricada frontal trancada, onda de choque curativa com cruzes de cura (+) subindo e brasão dourado no topo.
      - *Frame 3 (x: 192..255):* Estabilização do bastião de ferro com feixes verticais de infusão vital fluindo para o guerreiro e anel externo de onda tracejada se dissipando.
      - *Frame 4 (x: 256..319):* Postura fortificada contínua (-50% dano sofrido) com cúpula reluzente, escudos de torre firmes nas laterais e partículas de cura esmeralda flutuando suavemente.
      - *Frame 5 (x: 320..383):* Estado de equilíbrio sustentado com escudos ancorados, cúpula adamantina tênue e sutis fagulhas de regeneração, garantindo transição e loop limpos.
    - **Script Gerador Reprodutível:** Criado em `scripts/generate_skill_iron_fortress.js`, executável via Node.js nativo sem dependências externas adicionais, gravando em `public/assets/skills/warrior/iron_fortress.png` e espelhando em `public/textures/skills/warrior/iron_fortress.png`.

66. **Spritesheet da Habilidade Earthquake (`public/assets/skills/warrior/earthquake.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, contornos de rocha basáltica escura (`#0f172a` / `#292524`), fendas tectônicas em preto profundo preenchidas por magma incandescente (`#fef08a` / `#facc15` / `#ea580c` / `#dc2626`), blocos de pedra suspensos no ar (`#64748b` / `#a8a29e`), e nuvens densas de cinza vulcânica e fumaça escura.
    - **Geometria Radial Cataclísmica (pbaoe_self / 320% Dano / Fissura Sísmica 200px):** Ancorada centralmente em `(cx: 32, cy: 34)` cobrindo 360 graus. Fraturas radiais em cruz e X cortando até as bordas do frame, ondas de choque triplas em cascata (`R ≈ 29px`, `R ≈ 19px` e `R ≈ 10px`), colunas e gêisers de magma atingindo até `y = 4`, e detonação concussiva circular.
    - **Progressão dos 6 Frames:**
      - *Frame 0 (x: 0..63):* Ruptura tectônica no epicentro com flash em estrela de 8 pontas, abertura de fraturas em cruz e X revelando magma incandescente e anel de compressão de alta pressão.
      - *Frame 1 (x: 64..127):* Gêisers verticais de lava e magma irrompendo das fendas, ejeção balística de rochas de basalto para cima, expansão da onda de choque sísmica primária e faíscas vulcânicas.
      - *Frame 2 (x: 128..191):* Apogeu cataclísmico com ondas de choque triplas em cascata (raios ~29px, ~19px e ~10px), colunas maciças de magma no topo e blocos de rocha no zênite de altitude.
      - *Frame 3 (x: 192..255):* Deslocamento e quebra da onda de choque em anel tracejado, queda das rochas de basalto, lago de lava borbulhante e expansão de fumaça preta vulcânica espessa.
      - *Frame 4 (x: 256..319):* Impacto e esfacelamento dos blocos em cascalho pelo chão, resfriamento do magma em veios de brasas avermelhadas e nuvens de cinzas rolando pelo solo.
      - *Frame 5 (x: 320..383):* Fissuras tectônicas escuras permanentes no leito de rocha, cinzas e vapores tênues dissolvendo suavemente para transparência total.
    - **Script Gerador Reprodutível:** Criado em `scripts/generate_skill_earthquake.js`, executável via Node.js nativo sem dependências externas adicionais, gravando em `public/assets/skills/warrior/earthquake.png` e espelhando em `public/textures/skills/warrior/earthquake.png`.
67. **Spritesheet da Habilidade Firebolt (`public/assets/skills/mage/firebolt.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, contornos escuros limpos (`#451a03` / `#1c1917`), paleta térmica incandescente com núcleo branco puro (`#ffffff`), amarelo solar radiante (`#fef08a` / `#facc15`), âmbar e laranja de chama viva (`#fb923c` / `#f97316`), vermelho e carmesim profundo (`#ea580c` / `#dc2626` / `#991b1b`), e nuvens de fuligem/cinzas (`#686460` / `#44403c` / `#1c1917`).
    - **Geometria de Projétil Linear e Detonação (Straight Line / Linear Projectile / 125% Fire DMG / Ignite 3.0s):** Alinhado no eixo horizontal (`cy = 32`) com deslocamento e ponta perfurante apontando para a direita (`+X`). Escala interna calibrada em ~75-80% com amplas margens de segurança (14 a 18 pixels) em todas as bordas para eliminação completa de cortes na tela e visibilidade cristalina.
    - **Progressão dos 6 Frames:**
      - *Frame 0 (x: 0..63):* Ignição e disparo inicial (cx: 28, cy: 32) com embrião de bola de fogo compacto, flash estelar central, anel de compressão térmica e ejeção de faíscas com margens generosas.
      - *Frame 1 (x: 64..127):* Aceleração supersônica e estiramento cinético com ogiva aerodinâmica perfurante compacta (ponta em x: 44, cy: 32, comprimento 16px, r: 3.8px), núcleo branco-solar, corpo de chamas vermelhas/alaranjadas e cauda sinuosa trançada sem tocar as bordas.
      - *Frame 2 (x: 128..191):* Apogeu de velocidade e clivagem sônica do ar (ponta em x: 47, cy: 32) com cone de choque de Mach contido, pulso de diamante de compressão na esteira, brilho estelar perfurante na agulha e chuva de brasas sem corte.
      - *Frame 3 (x: 192..255):* Ruptura térmica e impacto direto no alvo centralizado em (cx: 32, cy: 32) com flash estelar branco-dourado, anéis de choque concussivos tracejados (raio max 15px), jatos de plasma e labaredas contidas com 15-18px de margem em todas as bordas.
      - *Frame 4 (x: 256..319):* Conflagração explosiva e detonação de chamas perfeitamente centralizada em (cx: 32, cy: 32) com lóbulos de fogo reduzidos (r: 5.5px), línguas de fogo saltando até 15px do centro, nuvens de fuligem e chuva de fagulhas com 16px de margem de segurança.
      - *Frame 5 (x: 320..383):* Rescaldo de fumaça e brasas esparsas centralizado em (cx: 32, cy: 32) com tufos volumétricos compactos (r: 5.5px), braseiro residual central e faíscas dissolvendo suavemente para transparência total com 17px de margem.
    - **Script Gerador Reprodutível:** Criado em `scripts/generate_skill_firebolt.js`, executável via Node.js nativo sem dependências externas adicionais, gravando em `public/assets/skills/mage/firebolt.png` e espelhando em `public/textures/skills/mage/firebolt.png`.

68. **Spritesheet da Habilidade Frost Nova (`public/assets/skills/mage/frost_nova.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, contornos escuros limpos (`#0c4a6e` / `#082f49`), paleta glacial fria com núcleo branco gelo (`#ffffff`), azul glacial translúcido (`#e0f2fe`), azul celeste congelante (`#38bdf8`), e azul profundo ártico (`#0284c7`).
    - **Geometria Radial Criogênica (Circle Ground / 120% Cold DMG / Freeze 2.0s):** Perfeitamente centrada em `(cx: 32, cy: 32)` com margem de segurança de 14px em todas as bordas. Erupção de espigões glaciais hexagonais, anéis de rime, estilhaçamento em pó de diamante e sublimação suave de névoa.
    - **Script Gerador Reprodutível:** `scripts/generate_skill_frost_nova.js`.

69. **Spritesheet da Habilidade Blink (`public/assets/skills/mage/blink.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, contornos de vácuo escuro (`#3b0764`), paleta dimensional mística com núcleo branco estelar (`#ffffff`), lilás astral pálido (`#fae8ff`), magenta radiante (`#d946ef`), e púrpura real profundo (`#a21caf` / `#86198f`).
    - **Geometria de Translocação Dimensional (Circle Ground / Teleport 240px / Chaos Magic):** Centrada em `(cx: 32, cy: 32)` com 14px de respiro. Desmaterialização com runas de vácuo, feixe vertical de dobra de espaço-tempo, túnel hiperespacial e apogeu de rematerialização com flash estelar de 8 pontas.
    - **Script Gerador Reprodutível:** `scripts/generate_skill_blink.js`.

70. **Spritesheet da Habilidade Chain Lightning (`public/assets/skills/mage/chain_lightning.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, contornos de tempestade índigo (`#1e1b4b`), paleta elétrica de alta voltagem com núcleo condutor branco puro (`#ffffff`), amarelo-limão plasma (`#fef08a` / `#fde047`), ciano ionizado (`#67e8f9`), e azul elétrico cintilante (`#0284c7`).
    - **Geometria de Descarga e Ricochete em Cadeia (Target Unit / Directional / 180% Lightning DMG / Chain 4):** Alinhado em `cy = 32` de `x ≈ 12` a `x ≈ 48`. Ionização pré-descarga, avanço supersônico em zigue-zague angular, apogeu do arco condutor espesso com bifurcações violentas, impacto no alvo e emissão de 3 arcos de ricochete saindo para alvos vizinhos.
    - **Script Gerador Reprodutível:** `scripts/generate_skill_chain_lightning.js`.

71. **Spritesheet da Habilidade Arcane Shield (`public/assets/skills/mage/arcane_shield.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, contornos de vácuo místico (`#2e1065`), paleta prismática perolada com branco puro (`#ffffff`), lilás pálido (`#f5d0fe`), ametista radiante (`#c084fc`), púrpura real (`#7e22ce`), e orbes de mana em ciano cintilante (`#38bdf8`).
    - **Geometria de Égide Protetora Centrada (Self Buff / Stance / Absorção de Dano via Mana):** Ancorada centralmente em `(cx: 32, cy: 30)` com base nos pés `(y: 48)`. Cúpula hexagonal facetada (raio 18px), 4 orbes orbitais nos vértices, pulso defensivo de absorção e selo rúnico no topo.
    - **Script Gerador Reprodutível:** `scripts/generate_skill_arcane_shield.js`.

72. **Spritesheet da Habilidade Blizzard (`public/assets/skills/mage/blizzard.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, contornos árticos escuros (`#0f172a`), paleta polar com branco puro (`#ffffff`), geada cristalina (`#f0f9ff`), azul nevasca (`#7dd3fc`), e azul glacial profundo (`#0284c7`).
    - **Geometria Rotacional Ciclônica Contínua (Continuous DoT / Circle Ground / 210% Cold DMG / Ice Storm 4.0s):** Centrada em `(cx: 32, cy: 32)` com passo de rotação angular de $60^\circ$ ($\pi/3$) por frame. 3 braços espirais de tempestade ártica, estalactites e granizo orbitando em turbilhão contínuo perfeitamente harmonizado em loop infinito ($360^\circ \equiv 0^\circ$).
    - **Script Gerador Reprodutível:** `scripts/generate_skill_blizzard.js`.

73. **Spritesheet da Habilidade Flame Pillar (`public/assets/skills/mage/flame_pillar.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, contornos de basalto e fuligem (`#451a03` / `#1c1917`), paleta vulcânica incandescente com núcleo branco-solar (`#ffffff`), amarelo solar (`#fde047`), laranja magma (`#f97316`), e vermelho carmesim ardente (`#ea580c` / `#dc2626`).
    - **Geometria de Coluna Vulcânica Vertical (Circle Ground / 260% Fire DMG / Volcanic Eruption):** Ancorada na base do solo `y = 48` subindo verticalmente até `y = 12` no ápice. Selo de calor no solo, erupção de gêiser de plasma, apogeu do pilar massivo de fogo, cogumelo de chamas na crista e colapso em braseiro residual.
    - **Script Gerador Reprodutível:** `scripts/generate_skill_flame_pillar.js`.

74. **Spritesheet da Habilidade Meteor (`public/assets/skills/mage/meteor.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, contornos de rocha meteorítica e cinzas (`#1c1917` / `#292524`), paleta apocalíptica com núcleo branco estelar (`#ffffff`), amarelo solar (`#fde047`), laranja incandescente (`#ea580c`), carmesim profundo (`#dc2626`), e vermelho sangue (`#7f1d1d`).
    - **Geometria de Cataclismo Celestial (Circle Ground / 350% Fire DMG / Celestial Impact):** Impacto centrado em `(cx: 33, cy: 38)`. Alvo rúnico com aproximação de sombra, reentrada atmosférica diagonal de bólido em chamas, ponto zero de colisão com flash estelar ofuscante, ondas de choque concussivas duplas, ejeção de blocos de basalto e cratera residual fumegante.
    - **Conclusão da Classe Mage:** Com a entrega de `meteor.png`, todas as 8 habilidades ativas do Mage (`firebolt`, `frost_nova`, `blink`, `chain_lightning`, `arcane_shield`, `blizzard`, `flame_pillar`, `meteor`) estão 100% implementadas em spritesheets 384x64 pixel art 16-bit, perfeitamente integradas no mockup sandbox, sincronizadas nas documentações e espelhadas em `public/textures/skills/mage/`.
    - **Script Gerador Reprodutível:** `scripts/generate_skill_meteor.js`.

75. **Spritesheet da Habilidade Quick Shot (`public/assets/skills/hunter/quick_shot.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, contornos escuros limpos (`#1e293b`), haste de madeira polida (`#b45309`), empena esmeralda de caçador (`#059669` / `#10b981`), ponta afiada de aço (`#cbd5e1` / `#ffffff`) e anéis de vácuo cinético.
    - **Geometria de Projétil Linear Rápido (Line Linear / Physical / Basic Ranged Arrow):** Centralizado ao longo do eixo `cy = 32` voando na direção `+X` com margens de segurança generosas (18px superior/inferior). Liberação do arco, aceleração supersônica com rastro aerodinâmico, apogeu de voo com anel de vácuo, perfuração no alvo com faíscas cinéticas e dissipação gradual.
    - **Script Gerador Reprodutível:** `scripts/generate_skill_quick_shot.js`.

76. **Spritesheet da Habilidade Split Arrow (`public/assets/skills/hunter/split_arrow.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, contornos escuros limpos (`#1e293b`), hastes de madeira (`#b45309`), penas esmeralda (`#10b981`), pontas prateadas reluzentes e faíscas cinéticas em leque.
    - **Geometria de Disparo em Cone Direcional (Cone Directional / Physical / 3 Piercing Arrows):** Alinhado ao longo de `cy = 32` abrindo em leque angular de 3 flechas independentes (centro, topo +15°, base -15°). Tensão e soltura concentrada, dispersão angular simétrica, apogeu de voo em leque perfurante com faíscas, impactos múltiplos sincronizados e dissolução suave dos resquícios de ar.
    - **Script Gerador Reprodutível:** `scripts/generate_skill_split_arrow.js`.

77. **Spritesheet da Habilidade Tumble (`public/assets/skills/hunter/tumble.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, contornos e sombras de terra batida (`#1c1917` / `#44403c`), poeira em tons de terra e pedra (`#78716c` / `#a8a29e` / `#d6d3d1`), esteira de fumaça e vento cinético (`#f1f5f9` / `#ffffff`), e faíscas de atrito douradas (`#fef08a` / `#f59e0b`). Sem silhueta humana redundante (focado puramente no efeito físico de poeira e vento do dash).
    - **Geometria de Arrasto de Solo e Esteira de Vento (Line Linear / Self Buff / Physical / Evasion +40% Speed):** Ancorada com base no piso `y ≈ 42..46`. Arranque inicial com ejeção de tufos de terra para trás e linhas de aceleração para frente, deslocamento veloz com esteira horizontal rente ao piso e cascalho voando, apogeu com ondas cônicas de vácuo (slipstream), frenagem com pés cravando no chão e leque de poeira espirrando para frente, elevação de volutas arredondadas de fumaça e dissipação serena das partículas residuais.
    - **Script Gerador Reprodutível:** `scripts/generate_skill_tumble.js`.

78. **Spritesheet da Habilidade Explosive Trap (`public/assets/skills/hunter/explosive_trap.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, mandíbulas mecânicas de ferro forjado e rebites de latão (`#1e293b` / `#475569` / `#b45309`), dentes afiados de aço (`#f1f5f9`), núcleo explosivo de frasco carmesim (`#ef4444` / `#fef08a`), e labaredas de plasma incandescente (`#f97316` / `#dc2626`).
    - **Geometria de Armadilha Mecânica e Detonação (Summon Totem / Circle Ground / 260% Fire DMG / Proximity Detonation):** Ancorada no solo em `(cx: 32, groundY: 42)`. Armadilha armada com mandíbulas abertas e pavio faiscante, ativação com pulso de aviso carmesim no chão e fechamento abrupto dos dentes, detonação violenta com anéis de fogo e ejeção de estilhaços metálicos, cogumelo de fogo alaranjado e dissipação em cratera carbonizada com fumaça residual.
    - **Script Gerador Reprodutível:** `scripts/generate_skill_explosive_trap.js`.

79. **Spritesheet da Habilidade Rain of Arrows (`public/assets/skills/hunter/rain_of_arrows.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, contornos escuros nítidos (`#1e293b`), hastes de cedro escuro (`#78350f` / `#b45309`), empenas verdes de caçador (`#059669` / `#10b981`), pontas pontiagudas de aço e poeira de impacto de terra (`#a8a29e` / `#d6d3d1`).
    - **Geometria de Chuva Contínua de Flechas (Continuous DoT / Circle Ground / 75% Phys DMG / AoE Barrage 4.0s):** Ancorada em elipse de solo centrado em `(cx: 32, groundY: 46)`. Sombra premonitória no solo e primeiras flechas rasgando os céus em ângulo, impactos iniciais cravando na terra com nuvens de poeira e vibração das hastes, salva maciça de flechas cobrindo a área, clímax da tempestade com saturação máxima de flechas fincadas e brilhos de impacto, assentamento gradual dos eixos e leito residual de flechas cravadas no campo.
    - **Script Gerador Reprodutível:** `scripts/generate_skill_rain_of_arrows.js`.

80. **Spritesheet da Habilidade Eagle Eye (`public/assets/skills/hunter/eagle_eye.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, paleta de acuidade mística e precisão com íris dourada âmbar (`#d97706` / `#f59e0b` / `#fef08a`), pupila em fenda negra (`#111827`), penas de águia em bronze e esmeralda (`#92400e` / `#10b981`), suportes de mira laser vermelhos (`#dc2626` / `#f97316`) e feixes de retículo brancos.
    - **Geometria de Percepção Sobrenatural e Foco (Self Buff / Physical / +30% Crit / +25% Speed):** Centrado em `(cx: 32, cy: 32)`. Retículo circular convergindo com olho em fenda fechada, abertura da íris dourada sob crista de penas de falcão, olhar penetrante de alta acuidade, ápice do Lock-On com suportes de mira vermelhos e feixe cruzado de alta precisão, incorporação do poder na aura do herói com penas ascendentes e glint estelar persistente.
    - **Script Gerador Reprodutível:** `scripts/generate_skill_eagle_eye.js`.

81. **Spritesheet da Habilidade Snipe (`public/assets/skills/hunter/snipe.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, dardo pesado de penetração de blindagem em aço forjado (`#1e293b` / `#475569` / `#cbd5e1` / `#ffffff`), aletas estabilizadoras turquesa aerodinâmicas (`#0d9488` / `#5eead4`), cones parabólicos de boom sônico ciano e branco (`#38bdf8` / `#ffffff`), e faíscas cinéticas douradas (`#f59e0b`).
    - **Geometria de Disparo Hipersônico Perfurante (Line Linear / Physical / 400% Phys DMG / Pierce All / Crit 100%):** Alinhado ao longo de `cy = 32` no sentido `+X`. Flash de boca com anel de pressão ultra-concentrado, aceleração hipersônica com onda de choque cônica parabólica, apogeu em velocidade terminal com ondas sônicas duplas e túnel de vácuo, impacto cinético estelar no alvo com anéis de choque dourados, transfixação de alvos e colapso suave das ondas de pressão.
    - **Script Gerador Reprodutível:** `scripts/generate_skill_snipe.js`.

82. **Spritesheet da Habilidade Ballista (`public/assets/skills/hunter/ballista.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, base de tripé em carvalho robusto e ferragens de ferro escuro (`#451a03` / `#78350f` / `#1e293b`), engrenagens de latão reluzente (`#b45309` / `#f59e0b`), lente óptica de mira esmeralda (`#10b981` / `#34d399`), proas de aço flexível e dardo pesado de sítio com ponta perfurante.
    - **Geometria de Torre de Sítio Automatizada (Summon Totem / Physical / Automated Turret 8.0s):** Ancorada na base em `(cx: 32, groundY: 44)` com altura de 32px e 16px de margem superior/inferior. Desdobramento do tripé no chão com puffs de poeira e travamento mecânico, abertura dos braços de aço com tensionamento da corda pelo guincho de latão, carregamento do dardo pesado com feixe laser de mira, DISPARO explosivo com ejeção do dardo e recuo da carcaça com fumaça, ciclo automático de reengatilhamento e postura vigilante de prontidão em campo.
    - **Conclusão da Classe Hunter:** Com a entrega de `ballista.png`, todas as 8 habilidades ativas do Hunter (`quick_shot`, `split_arrow`, `tumble`, `explosive_trap`, `rain_of_arrows`, `eagle_eye`, `snipe`, `ballista`) estão 100% implementadas em spritesheets 384x64 pixel art 16-bit, integradas no mockup sandbox com renderização dinâmica em arena e no inspector, e espelhadas em `public/textures/skills/hunter/`.
    - **Script Gerador Reprodutível:** `scripts/generate_skill_ballista.js`.

83. **Spritesheet da Habilidade Twin Daggers (`public/assets/skills/rogue/twin_daggers.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, contornos escuros limpos (`#1e293b`), lâminas afiadas de aço prateado (`#64748b` / `#cbd5e1` / `#ffffff`), e faíscas metálicas de atrito douradas (`#f59e0b` / `#fef08a`).
    - **Geometria de Ataque Duplo Cruzado (Target Unit / Physical / 110% Dual Strike Flurry):** Centrado em `(cx: 32, cy: 32)`. Primeiro corte diagonal descendente, segundo corte em ângulo oposto, apogeu em 'X' incandescente no centro, onda de choque de laceração em expansão, segmentação das incisões e dissipação suave para transparência total.
    - **Script Gerador Reprodutível:** `scripts/generate_skill_twin_daggers.js`.

84. **Spritesheet da Habilidade Poison Blade (`public/assets/skills/rogue/poison_blade.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, contornos escuros limpos (`#14532d`), paleta venenosa virulenta com verde-ácido e esmeralda (`#16a34a` / `#4ade80` / `#a3e635`), gotas viscosas de toxina e bolhas efervescentes (`#bef264`).
    - **Geometria de Lâmina Envenenada e Gotas Viscosas (Target Unit / Chaos / 160% Poison DoT 5.0s):** Centrado em `(cx: 32, cy: 32)`. Lâmina cortando com camada espessa de veneno, impacto do corte corrosivo com esguicho perpendicular de toxina, apogeu da erupção ácida com gotículas tóxicas espirrando em leque, formação e estouro de bolhas viscosas com vapores corrosivos subindo, expansão das nuvens de gás e dissipação das névoas translúcidas.
    - **Script Gerador Reprodutível:** `scripts/generate_skill_poison_blade.js`.

85. **Spritesheet da Habilidade Shadow Step (`public/assets/skills/rogue/shadow_step.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, contornos de escuridão pura (`#180828` / `#3b0764`), paleta sombria e caótica com roxo profundo (`#7e22ce`), magenta radiante (`#d946ef`), lilás etéreo (`#f5d0fe`) e brilho estelar branco.
    - **Geometria de Teleporte pelas Sombras e Golpe Crítico (Target Unit / Chaos / 190% Teleport Behind / Crit):** Centrado em `(cx: 32, cy: 32)`. Vórtice espiral de sombras na origem, colapso de vácuo místico, rematerialização súbita nas costas do alvo com tentáculos de escuridão, apogeu do backstab com corte crítico duplo magenta ofuscante e flash estelar, onda de choque de sangria sombria e dissipação etérea suave.
    - **Script Gerador Reprodutível:** `scripts/generate_skill_shadow_step.js`.

86. **Spritesheet da Habilidade Fan of Knives (`public/assets/skills/rogue/fan_of_knives.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, lâminas de arremesso em aço forjado (`#475569` / `#cbd5e1` / `#ffffff`), cabos de madeira (`#78350f`), anéis circulares de vento translúcido e faíscas metálicas (`#f59e0b` / `#fef08a`).
    - **Geometria Radial Centrífuga de 360 Graus (PBAoE Self / Physical / 135% 360° Knife Burst):** Centrada em `(cx: 32, cy: 32)` com raio máximo de 27px (margens de 5px em relação ao quadro). Giro central de iniciação com 8 punhais concêntricos, disparo centrífugo simultâneo das 8 adagas com esteiras de vento, apogeu simétrico com onda de choque e faíscas, impacto de alcance máximo nas 8 pontas, transfixação periférica e dissolução das esteiras de ar.
    - **Script Gerador Reprodutível:** `scripts/generate_skill_fan_of_knives.js`.

87. **Spritesheet da Habilidade Smoke Screen (`public/assets/skills/rogue/smoke_screen.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, frasco de vidro estilhaçando com centelhas químicas (`#c084fc` / `#f5d0fe`), nuvens volumétricas densas em cinza-chumbo e roxo meia-noite (`#1e1b4b` / `#3b0764` / `#475569` / `#64748b`), e bordas de fumaça lilás (`#c084fc`).
    - **Geometria de Ocultação Tática e Cortina de Fumaça (PBAoE Self / Chaos / 100% Evasion / Blind 3.5s):** Ancorada no solo em `(cx: 32, groundY: 44)`. Frasco químico se partindo no chão com estilhaços voando e jatos de gás, erupção agressiva de lóbulos de fumaça, apogeu da cortina com cúpula densa de ocultação total, expansão horizontal e elevação suave da nuvem, rarefação abrindo fendas e dissipação final em volutas tênues.
    - **Script Gerador Reprodutível:** `scripts/generate_skill_smoke_screen.js`.

88. **Spritesheet da Habilidade Adrenaline (`public/assets/skills/rogue/adrenaline.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, ondas cardiovasculares carmesim e rubi (`#7f1d1d` / `#991b1b` / `#dc2626` / `#ef4444` / `#f87171`), faíscas douradas de velocidade pura (`#f59e0b` / `#fde047` / `#fef08a`), e flash estelar branco no peito.
    - **Geometria de Surto Fisiológico e Reflexos Instantâneos (Self Buff / Physical / +40% Atk/Mv / Recover 30 MP):** Centrado em `(cx: 32, cy: 32)` com base nos pés `y: 46`. Pulso sistólico em onda cardíaca (ECG) no peito, anéis de choque cardiovascular em expansão, apogeu do surto com anéis duplos de pulsação rubi e canais verticais de sangue acelerado, aura colunar de chevrons ascendentes, postura estabilizada com feixes de agilidade e centelhas duradouras de prontidão.
    - **Script Gerador Reprodutível:** `scripts/generate_skill_adrenaline.js`.

89. **Spritesheet da Habilidade Blade Flurry (`public/assets/skills/rogue/blade_flurry.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, estocadas de adagas de aço forjado (`#475569` / `#94a3b8` / `#cbd5e1` / `#ffffff`), anéis sônicos ciano e branco (`#bae6fd` / `#ffffff`), e faíscas metálicas cinéticas (`#f59e0b` / `#fef08a`).
    - **Geometria de Saraivada de Estocadas em Cone Direcional (Cone Directional / Physical / 360% 6 Rapid Piercing Stabs):** Alinhado ao longo de `cy = 32` na direção `+X` em leque frontal de ~60°. Iniciação com as 2 primeiras estocadas saindo da origem, aceleração com 3 vetores de penetração, apogeu com 6 estocadas ultrarrápidas sobrepostas, impacto penetrante no alvo com anel de choque e estilhaços, retração das lâminas com colapso do vácuo e dissipação serena das esteiras de ar.
    - **Script Gerador Reprodutível:** `scripts/generate_skill_blade_flurry.js`.

90. **Spritesheet da Habilidade Shadow Clone (`public/assets/skills/rogue/shadow_clone.png`):**
    - **Especificação Técnica:** Formato PNG horizontal de 384x64 pixels composto por 6 frames contíguos de 64x64 pixels com fundo transparente.
    - **Estilo Visual Pixel Art 16-bit:** Sem anti-aliasing blur, silhueta espectral encapuzada de pura escuridão e violeta (`#090514` / `#180828` / `#3b0764` / `#7e22ce`), olhos púrpuras brilhantes acendendo sob o capuz (`#c084fc` / `#f5d0fe` / `#ffffff`), adagas gêmeas de caos e poça de ancoragem sombria no solo.
    - **Geometria de Clone das Sombras Autônomo (Summon Totem / Chaos / Shadow Duplicate 7.0s):** Ancorada na base em `(cx: 32, groundY: 44)` com altura total de 32px e margens de 16px. Poça sombria se abrindo no solo com tentáculos de escuridão, elevação e solidificação da silhueta espectral encapuzada, despertar com ignição dos olhos violeta e forja das adagas gêmeas, apogeu de prontidão com postura cruzada e chamas de caos, postura vigilante autônoma em campo e loop sustentado de combate durante toda a duração da invocação.
    - **Conclusão Definitiva do Catálogo de Habilidades:** Com a entrega de `shadow_clone.png`, **todas as 32 habilidades ativas do Myriad Tales Web (8 Warrior, 8 Mage, 8 Hunter e 8 Rogue) estão 100% implementadas em spritesheets 384x64 pixel art 16-bit com canal alfa puro**, cadastradas no mockup sandbox (`public/skills_mockup.html`), com renderização dinâmica em arena e no inspector, sincronizadas em Tasks.md e espelhadas em `public/textures/skills/`.
91. **Calibração Comportamental das Habilidades Ativas (`GameEngine.ts` & `SkillDatabase.ts`):**
    - **Orientação Horizontal Estrita (Sem Rotação Vertical Indesejada):**
      - Habilidades como Explosive Trap, Heavy Strike e cortes direcionais não rotacionam verticalmente pelo ângulo do mouse. O espelhamento direcional agora ocorre estritamente no eixo horizontal (`scale(-1, 1)`) com base no `facingLeft` do jogador.
    - **Posicionamento Frontal de Habilidades Cônicas e Single Target:**
      - Cleave, Ground Slam e Heavy Strike agora projetam seus pontos de impacto e efeitos visuais nitidamente à frente do personagem (+42px e +38px na direção para a qual o herói está olhando), eliminando sobreposição indesejada no centro do corpo.
    - **Ajustes de Elevação Vertical (`offsetY`):**
      - Habilidades corporais como Whirlwind, Iron Fortress e Earthquake receberam deslocamento vertical de -12px, alinhando o centro dos anéis e auras com o tórax e silhueta do guerreiro.
    - **Execução Única de Animação para Self Buffs (`isOneShotAnim`):**
      - Habilidades de aprimoramento próprio (Iron Fortress, Arcane Shield, Eagle Eye, Adrenaline) agora tocam sua animação visual de 6 frames exatamente 1 única vez ao serem conjuradas, enquanto o buff numérico permanece ativo normalmente no herói.
    - **Chain Lightning em Círculo Terrestre (Cursor AoE):**
      - Reconfigurado de projétil linear para `circle_ground`. Ao clicar na arena, uma tempestade elétrica em círculo atinge instantaneamente até 4 monstros aleatórios na área, projetando raios verticais apontados para baixo sobre cada alvo atingido.
    - **Blizzard, Flame Pillar e Meteor como Cursor AoE:**
      - As magias de área do mago foram unificadas para a geometria `circle_ground`, permitindo conjuração pontual na posição exata do cursor do mouse.
    - **Rogue Shadow Clone como Companheiro Pet Dinâmico:**
      - O Shadow Clone agora opera como um pet autônomo com máquina de estados integrada (`Idle`, `Walk`, `Attack01`). Quando sem inimigos próximos, ele orbita e acompanha suavemente o jogador; ao avistar monstros em um raio de até 220px, ele se desloca ativamente até o alvo e desfere ataques com animação oficial do Rogue e SFX dedicado.
    - **Sincronização de Classes no DevTools:**
      - Ao alternar de classe no painel de DevTools, as habilidades equipadas nos 4 slots da hotbar são automaticamente resetadas para as habilidades iniciais padrão da classe selecionada (`getDefaultSkillsForClass`), impedindo incompatibilidades de tags e dados residuais entre diferentes arquétipos.
    - **Fast Travel por Ato no DevTools (Resolução de Carregamento Assíncrono):**
      - Ao clicar em qualquer cidade de Ato (Oakhaven, Port of Shadows, Iron Bastion), o motor detecta a transição de Ato, invoca `worldMap.setAct(act)` carregando imediatamente a lista correta de waypoints e auto-desbloqueia a cidade alvo, executando o teleporte e transição de tela sem travamentos ou falhas de busca.
    - **Persistência em Nuvem com Supabase e Fallback Local (`CloudSaveManager.ts`):**
      - Integração com PostgreSQL Serverless no Supabase via Vercel Storage na região de São Paulo (`gru1`).
      - Tabela relacional `player_saves` com políticas RLS ativas para leitura e escrita por `user_id`.
      - Snapshot serializado em coluna `save_data jsonb` contendo nível, XP, ouro, classe, sangue, ascendências, materiais, habilidades, nós da árvore de passivas, inventário de 20 slots, equipamentos e waypoints.
      - State locks assíncronos (`isSaving`, `isLoading`) impedindo sobrecarga no loop de renderização a 60fps.
      - Disparo automático de salvamento em 3 momentos: transição entre zonas (`applyZoneTransfer`), ciclo periódico de 3 minutos e fechamento da aba do navegador (`beforeunload`).
      - Fallback automático e transparente em `LocalStorage` para garantir persistência offline e redundância total de dados.
    - **Tela de Título e Autenticação Supabase Auth (`TitleScreen` & `CloudSaveManager.ts`):**
      - Criação da visualização inicial `activeView = 'title'`, bloqueando renderização da arena e do herói até autenticação válida.
      - Logotipo estilizado de Myriad Tales com banner rúnico superior no Canvas Full HD 1080p.
      - Modal central de autenticação 9-slice Ornate Dark Red (`600x500` px) com abas comutáveis `SIGN IN` e `CREATE ACCOUNT`.
      - Captura de texto interativa no Canvas para `EMAIL ADDRESS` e `PASSWORD` (com máscara `***`), navegação por tecla `Tab`, submissão por `Enter`, backspace e cursor de digitação intermitente.
      - Métodos `CloudSaveManager.signIn()`, `signUp()` e `getCurrentSessionUser()` com tratamento completo de erros, feedback de status visual em tempo real e auto-login por sessão persistente.
      - Botão `SETTINGS` direto na Title Screen, comutando para a tela de configurações e retornando via `Escape` ou pelo botão `MENU`/`BACK` no canto superior direito.
      - Quarentena de HUD na tela de configurações quando o jogador não estiver autenticado (`!this.authenticatedUser`), ocultando controles superiores do jogo e impedindo acesso não autorizado à arena.
      - Roteamento inteligente de retorno (`settingsReturnView`), garantindo que o fechamento das configurações preserve exatamente a origem da navegação (`title` ou `game`).
      - Arquitetura de versionamento granular ativo (`src/version.ts`) iniciada em `v0.1.000 ALPHA` e avançada para `v0.1.002 ALPHA` com incremento contínuo a cada nova atualização.
    - **Tela de Seleção e Criação de Personagens (`CharacterSelect` & `CharacterCreate`):**
      - **Visão de Seleção (`activeView === 'character_select'`):**
        - Grid horizontal contendo 4 slots de heróis em formato de cards (`280x480` px) com molduras 9-slice Ornate Dark Red e fundos individuais.
        - Exibição de heróis criados com: Nome do personagem, Classe, Nível, Divisor rúnico, Sprite animado Idle 16-bit com espelhamento horizontal, Nome do Ato/Zona atual e data/hora do último salvamento.
        - Botão `ENTER` para carregar o personagem e entrar diretamente no mundo.
        - Botão `DELETE` com estado de confirmação seguro (`CONFIRM DELETE?`) para exclusão permanente do banco.
        - Cards vazios exibindo indicador de slot vago, ícone rúnico `+` e botão minimalista `CREATE`.
        - Botões inferiores de navegação: `LOGOUT` (retorno à Title Screen com encerramento de sessão) e `SETTINGS`.
      - **Visão de Criação (`activeView === 'character_create'`):**
        - Modal de forja de heróis (`1000x680` px) com campo de texto central para inserção do Nome do Herói (com validação e limite de caracteres).
        - Cards de seleção para as 4 Classes Oficiais com preview animado Idle em tempo real e características exclusivas:
          - **Warrior:** Melee, Armor, Brute Force.
          - **Mage:** Spells, Elements, Area Damage.
          - **Hunter:** Bows, Agility, Distance Shots.
          - **Rogue:** Daggers, Bleed, Shadows & Pets.
        - Botão `CREATE` para instanciar o herói com as habilidades iniciais da classe, gravar na conta em nuvem no Supabase e iniciar o jogo em Oakhaven Town (`act1_stage1`).
        - Botão `CANCEL` e atalho de teclado `Escape` para retornar à tela de seleção de personagens.
      - **Esquema de Salvamento Multi-Personagem (`CloudSaveManager.ts`):**
        - Interface `CharacterSaveData` com isolamento estrito de inventário, equipamentos, passivas, waypoints desbloqueados, materiais, nível e status por herói.
        - Interface `AccountSaveData` vinculada ao `user_id` da conta Supabase, com suporte a migração automática de saves legados de versão única.
      - **Hiperlink Oficial do Discord na Tela de Título:**
        - Botão interativo `DISCORD` reposicionado no canto superior direito da tela (`x: width - 174`, `y: 20`, `150x40` px) com o ícone oficial (`discord.png`) e tipografia rigorosamente centralizados, moldura 9-slice com hover em cor da marca `#5865F2` e redirecionamento seguro via `window.open('https://discord.gg/kju3TkHUhC', '_blank')`.
        - Botão `SETTINGS` mantido centralizado na porção inferior do modal.
      - **Sistema de Tipos de Usuário (Roles: Admin, VIP, User):**
        - Definição do tipo estrito `UserRole = 'admin' | 'vip' | 'user'` na camada de dados (`CloudSaveManager.ts`), com valor padrão `'user'`.
        - Badge de role integrado visualmente no cabeçalho da tela de seleção de heróis: `ADMIN` em vermelho `#ef4444`, `VIP` em dourado `#eab308` e `USER` em azul celestial `#38bdf8`.
        - Proteção de privilégios na tela de configurações (`Settings`): a aba `DEVTOOLS` (teleporte de atos, troca instantânea de classe e depuração) é renderizada e liberada para clique exclusivamente para contas com role `admin`. Contas `vip` e `user` têm acesso estritamente a `GRAPHICS` e `AUDIO`.
      - **Purificação da Economia e Pontos Iniciais do Herói:**
        - Remoção de valores herdados de testes de bancada no motor: ouro inicial resetado para `0`, materiais de forja zerados (`ironScraps: 0`, `arcaneDust: 0`, `forgedIngot: 0`, `voidCore: 0`) e pontos passivos iniciais calibrados para `0` no nível 1.
        - Mecânica de reembolso da árvore de passivas atualizada: o botão de reset reembolsa com precisão matemática a quantidade exata de nós alocados pelo jogador (`allocatedNodes.size`), em vez de injetar um valor fixo arbitrário.
      - Versão avançada para `v0.1.007 ALPHA`.

62. **Aba GENERAL in-game e Retorno à Seleção de Personagens (`v0.1.008 ALPHA`):**
64. **Hotbar Modular e Padronizacao UI (`v0.1.025 ALPHA`):**
    - Substituicao da hotbar inferior por 3 modulos pixel art dedicados em `public/textures/ui/`: `hotbar_potions.png` (pocoes Q e E), `hotbar_skills.png` (skills 1 a 4) e `hotbar_passives.png` (passivas 5 a 8).
    - Integracao de `action_slot.png` (42x44px) nos slots do Utility Hub (`P`, `K`, `B`, `I`).
    - Isolamento de cliques de mouse para impedir vazamento atraves do modal de Spellbook para a hotbar inferior.
    - Ocultacao das abas de classe do Spellbook ate o desbloqueio do 3º Fragmento Divino.

65. **Rebalanceamento do Taint Forge (`v0.1.026 ALPHA`):**
    - Localizado no ferreiro Blacksmith (`GameEngine.ts` linhas 7150 a 7350 e `ItemGenerator.ts` linhas 320 a 380).
    - Substituicao de todas as mencoes a Chaos Damage por **Cosmic Damage**.
    - 4 Desfechos Rebalanceados:
      - 10.0% Eldritch Awakening: Masterwork +10, +35% All Stats, Cosmic Burst on Hit e travamento permanente contra refino (`isTainted = true`, `isRefineLocked = true`).
      - 25.0% Twisted Mutation: Masterwork +10, +15% Cosmic Damage, travamento permanente contra refino (`isTainted = true`, `isRefineLocked = true`).
      - 30.0% Corrupted Stasis: Reseta refino para +0. Item permanece forjavel e nao perde afixos nem fica travado.
      - 35.0% Cosmic Surge: Reseta refino para +0 e rerrola 1 afixo aleatorio (prefixo ou sufixo). Item nao e destruido.
    - Trava de seguranca ativa impedindo insercao de itens ja corrompidos ou travados no slot de alvo ou no refino.

66. **Tela de Online Lobby & Multiplayer Rooms (`src/GameEngine.ts` - v0.1.027 ALPHA):**
    - **Ponto de Acesso e Fluxo de Entrada:**
      - Tela de selecao de personagens (`character_select`) possui botoes inferiores limpos: `LOGOUT` e `SETTINGS`.
      - Clicar em **`ENTER`** no card de qualquer heroi ativo (ou concluir a criacao de um novo heroi) carrega os dados e inventario na memoria via `enterLobbyWithCharacter()` e navega diretamente para o **`lobby`** (`activeView === 'lobby'`).
    - **Layout e Renderizacao (`drawLobbyScreen` - linhas 9770 a 10000):**
      - **Cabecalho:** Titulo dourado `LOBBY` e botao `[BACK]` no canto superior direito para retornar a selecao de herois (comutavel com `Escape`).
      - **Lado Esquerdo (58%): GLOBAL CHAT**
        - Titulo dourado `#fef08a`.
        - Caixa de mensagens sem timestamps, exibindo remetente colorido e mensagem com quebra de linha.
        - Campo de digitacao com cursor pulsante e botao `[SEND]` (envio via `Enter` ou clique).
      - **Lado Direito (42%): ROOMS**
        - Titulo centralizado `ROOMS` em dourado `#fef08a` acima do modal de salas.
        - Lista de salas com selecao de card, nome, host, Ato e contador `[X/4]`. Sem salas mock por padrao (lista vazia aguardando criacao ou busca real).
        - Barra de acoes inferior com botoes compactos (altura 32px) alinhados a direita: `[REFRESH]` (90px), `[CREATE ROOM]` (120px) e `[JOIN ROOM]` (110px).
    - **Modal de Criacao de Sala (`drawCreateRoomModal` - linhas 10200 a 10300):**
      - Ao clicar em `[CREATE ROOM]`, abre overlay modal escuro (`380x320px`) centralizado.
      - **Campo 1: Room Name:** Input de texto editável com cursor piscante (padrão: `[HeroName]'s Party`).
      - **Campo 2: Password (Optional):** Input com máscara oculta (`•••`). Se deixado em branco, a sala é pública e livre; se preenchido, torna a sala privada.
      - **Campo 3: Starting Act:** Seletores horizontais interativos filtrados estritamente pela progressao do personagem (`worldMap.clearedWaypoints`).
      - **Navegacao e Acoes:** Alternância de foco entre os campos via clique ou tecla `Tab`. Botoes `[CANCEL]` e `[CONFIRM]` (também acionável por `Enter` ou cancelável por `Escape`).
    - **Modal de Validação de Senha (`drawJoinPasswordModal` - linhas 10300 a 10385):**
      - Ao tentar entrar em uma sala com badge `• [LOCKED]`, um popup modal solicita a senha da sala antes de permitir o acesso.
      - Validação de senha local e imediata com rejeição sonora caso incorreta.
    - **Supabase Realtime Network (`src/LobbyNetworkManager.ts`):**
      - **Presence Sync (Salas Vivas):** Utiliza o canal `online_lobby` com Realtime Presence do Supabase (`channel.track({ userId, room })`). A sala criada pelo Host só existe e fica visível na lista enquanto o navegador do Host estiver conectado ao Lobby ou jogando na partida. Ao fechar a aba, clicar em `[BACK]`, pressionar `Escape` ou retornar à seleção de personagens pelo botão `RETURN TO CHARACTER SELECT` na aba General das configurações (`GameEngine.ts` linha 8130), o status da Presence e a sessão P2P são completamente encerrados (`leaveLobby()` e `cleanup()`), destruindo a sala e limpando a lista para todos os jogadores.
      - **Broadcast Sync (Chat Global Real-Time):** Utiliza `broadcast` no canal `online_lobby` com evento `chat`. Toda mensagem enviada no chat do Lobby é transmitida para todos os jogadores online simultaneamente sem delay.
    - **Entrada no Jogo:**
      - **Host:** Ao clicar em `[CONFIRM]` no modal de criação, o Host entra diretamente na partida no Ato selecionado com tela de transição de loading (`pendingZoneId = startZone`), sem precisar selecionar a própria sala.
      - **Client:** Clicar em `[JOIN ROOM]` conecta a sala selecionada e dispara a transição com tela de loading para a zona do mundo correspondente ao Ato da sala (`pendingZoneId = startZone`).
    - **Manipulacao de Entradas:**
      - Cliques de mouse gerenciados por `handleLobbyClick` (linhas 10125 a 10320) com intercepcao prioritaria quando o modal de criacao estiver aberto.
      - Digitacao de texto e atalhos gerenciados no evento `keydown` (linhas 1845 a 1910).
      - Envio de mensagens de chat processado por `sendLobbyChatMessage()` (linhas 10325 a 10350).
      - Criacao e confirmacao de salas processadas por `confirmCreateRoom()` (linhas 10350 a 10375).

67. **Multiplayer P2P Cooperativo WebRTC (`src/MultiplayerP2PManager.ts` & `GameEngine.ts` - v0.1.034 ALPHA):**
    - **Recompensas Compartilhadas de Abate (Shared Kill Rewards):**
      - Jogadores que estiverem na mesma sala e zona (`zoneId`) compartilham automaticamente a experiência (`addExperience`) e o ouro (`gold`) ao abater monstros (`kill_reward`).
      - Quando um Boss ou Mini-Boss é derrotado por qualquer jogador na zona, a conclusão de área (`isZoneCleared`), o desbloqueio no mapa-múndi (`markZoneCleared`), o avanço de fragmentos (`handleZoneCleared`) e o banner de vitória com áudio triunfal (`area_clear`) são disparados simultaneamente para todos os membros presentes na instância.
    - **Sinalização WebRTC via Supabase (Handshake):**
      - Criação e adesão à sala acionam `MultiplayerP2PManager.getInstance().initSession(roomId, userId, isHost, targetHostId)`.
      - O Host e os Clients trocam ofertas SDP (`offer`), respostas (`answer`) e candidatos ICE (`candidate`) pelo canal privado `p2p_room_[roomId]` no Supabase.
      - **Resolução do Target Peer:** Resolvido o descasamento de roteamento onde o Client enviava ofertas para `'host'` e o Host ignorava pacotes cujo `targetPeerId` não era seu `userId`. Agora o Host aceita tanto o seu ID quanto o alias `'host'`, e o Client recebe o `room.hostId` explicitamente ao entrar na sala.
    - **Canal de Dados P2P Direto (WebRTC DataChannel) & Fallback em Tempo Real:**
      - Conexão ponto a ponto direta entre os navegadores via RTCDataChannel não confiável (`ordered: false, maxRetransmits: 0`), minimizando latência e jitter.
      - STUN gratuito do Google (`stun:stun.l.google.com:19302`) configurado para travessia de NAT.
      - **Fallback Híbrido Supabase Broadcast:** Caso o canal WebRTC DataChannel esteja em fase de conexão ou seja bloqueado por NATs simétricos/firewalls corporativos restritivos, o método `broadcastPacket()` transmite os pacotes do jogo (`player_sync`, `monster_sync`, `monster_damage`, `kill_reward`) automaticamente pelo canal de broadcast do Supabase (`p2p_room_[roomId]`), garantindo 100% de visibilidade e sincronização imediata entre os jogadores em qualquer rede.
    - **Remoção de Pausas (Continuous Real-Time Loop):**
      - O motor de jogo não congela o mundo quando o jogador abre Árvore de Passivas (`P`), Mapa (`M`), Ascendências (`K`), Spellbook (`B`), Configurações (`Esc`) ou Inventário (`I`). O loop principal continua executando `update(dt)` continuamente para todas as `inGameViews`, mantendo regeneração, cooldowns, perseguição de monstros e sincronização multiplayer ativos.
    - **Instâncias Autônomas e Adoção Suave de Instância (Zero Resets de Monstros):**
      - **Entrada do Host em Instância Ocupada:** Quando o Client entra primeiro em uma masmorra/mapa, ele gera e simula a instância como mestre local. Se o Host decidir entrar no mesmo mapa posteriormente, o Host detecta a presença do Client e **não executa novo spawnMonsters()**, adotando imediatamente o estado dos monstros já vivos e feridos via `applyRemoteMonstersSync()`. Isso elimina 100% o bug onde os monstros resetavam ou renasciam ao Host chegar.
      - **Isolamento de Jogadores Remotos:** Cada pacote `player_sync` carrega o `zoneId` atual do jogador. O `ySortList` do renderizador filtra os heróis remotos, exibindo apenas aliados que estejam fisicamente na mesma zona/instância (`!peer.zoneId || peer.zoneId === this.currentZone.id`).
      - **Isolamento de Monstros:** Clientes só recebem e renderizam `monster_sync` e transmitem `monster_damage` para a zona em que estão atualmente (`packet.zoneId === this.currentZone.id`). Caso o Host mude de zona (ou morra e retorne para a cidade), o cliente que permaneceu na masmorra continua em sua instância sem ser puxado involuntariamente para a cidade.
    - **Eliminação de Botões Fantasmas e Isolamento de Cliques do Header:**
      - **Remoção de Settings no Character Selection:** Removidos os botões de Settings da tela de seleção de personagens (tanto o botão inferior quanto a interceptação de cliques). O botão de LOGOUT foi centralizado na tela.
      - **Isolamento de Cliques no Top Header:** Cliques na barra superior (abas e botão de engrenagem no canto superior direito) foram estritamente condicionados a visões ativas dentro do jogo (`inGameViews`), impedindo que cliques acidentais nos menus iniciais ou de seleção de personagens abram telas de configuração invisíveis.
    - **Sincronização Autoritária de Monstros:**
      - Quando jogadores compartilham a mesma zona, o Host coordena a IA e transmite `monster_sync` 20 vezes por segundo com vida, afixos e estados, enquanto danos causados por clientes são validados pelo Host via `monster_damage`.
    - **Correção de Vazamento de Teclas nos Menus (`GameEngine.ts` linhas 1978 a 2045):**
      - Trava estrita de escopo (`inGameViews.includes(this.activeView)`). Atalhos de habilidades, poções, painéis e retorno do Escape agora são ignorados completamente se o jogador estiver fora de uma partida.

68. **Revisão e Mecânicas Reais da Árvore de Passivas (`src/PassiveTree.ts` - v0.1.036 ALPHA):**
    - **Ajuste na Keystone Heart of the Titan (`The Colossus`):**
      - Removido o descritor de "Hits cannot be Evaded", alinhando o design com a regra de que o combate não utiliza mecânica de precisão ou erro aleatório (miss/evasion) para ataques regulares do jogador.
      - Efeitos ativos consolidados e 100% funcionais em `recalculateStats()`: **+250 Vida Máxima** (`maxLife`) e **-40% Mana Máxima** (`manaMult: 0.6`).
    - **Implementação Completa da Keystone Thor's Wrath (`The Colossus`):**
      - **Atributos Reais de Combate:** Concede **-20% de Velocidade de Ataque** (`atkSpeedMult: 0.8` aplicado em `recalculateStats`) e **+30% de Duração de Stun/Hurt** nos monstros (`stunDuration: 0.3` aplicado no `hurtTimer` dos inimigos).
      - **Mecânica da Onda Sísmica (Seismic Shockwave):** Golpes corpo a corpo desferidos com a Keystone alocada disparam uma fratura sísmica no solo (`thors_wrath_shockwave`), causando 55% de dano em área radial aos monstros ao redor com áudio estrondoso de terremoto (`earthquake`).
      - **Spritesheet 16-bit com Margem de Segurança Antiderrapante (Anti-Clipping):** Gerada em `public/assets/passives/thors_wrath_shockwave.png` (384x64 px, 6 frames de 64x64) com folga garantida de 2 a 3 pixels de cada borda para prevenir qualquer corte de sprite durante a renderização.
      - **Central de Animações Geral no Sandbox (`public/skills_mockup.html`):** Adicionada a aba `PASSIVES & KEYSTONES`, permitindo inspecionar, testar e sincronizar efeitos visuais e animações da árvore astral e outros módulos do jogo.
    - **Implementação Completa da Keystone Avatar of Flame (`The Solar Phoenix` - v0.1.037 ALPHA):**
      - **Texto e Nomenclatura Atualizada:** Ajustada a descrição para refletir a terminologia oficial de dano Cósmico: *"50% of Physical and Cold converted to Fire. 35% More Fire Damage. Deal no Cosmic damage."*
      - **Conversão de Dano Real em `recalculateStats()`:** 50% dos bônus de dano Físico e 50% dos bônus de dano de Gelo são convertidos e somados diretamente ao dano de Fogo (`incFirePct`).
      - **Multiplicador More Fire Damage:** Aplica o multiplicador não-linear de **+35% More Fire Damage** sobre todo o dano ígneo consolidado.
      - **Supressão Total de Dano Cósmico:** Zera e bloqueia dano Cósmico (`incChaosPct = -100.0` e `rawPlayerDmg = 0` para skills de dano Cósmico).
      - **Implementação Completa da Keystone Solar Corona (`The Solar Phoenix` - v0.1.038 ALPHA):**
      - **Mecânica de Incêndio (Ignite) nos Monstros:** Golpes e habilidades de fogo (ou convertidas por Avatar of Flame) aplicam o status de Ignite nos monstros (`burnTimer` de 3.5s), com dano de queima por segundo de 30% do impacto com precisão float e zero alocação de lixo em loop.
      - **Aura Solar Radiante (Solar Corona Aura):** Quando a Keystone está ativa, todo inimigo em chamas projeta uma aura coronal em expansão causando a cada 0.5s 40% do dano de queima para todos os inimigos em um raio fixo no mundo de 90px com números flutuantes de ouro solar (`#fbbf24`).
      - **Desacoplamento de Escala do Monstro e Suporte a Radius:** A escala da sprite da aura foi completamente desacoplada do multiplicador de tamanho do monstro (`m.scale`), mantendo seu raio canônico constante tanto em monstros normais quanto em bosses e minibosses gigantes, além de já suportar multiplicadores de `areaRadius`.
      - **Padronização Sistêmica de Área (AoE & Radius Engine-Wide):** Estendido para todo o sistema de combate: todas as habilidades em área (cones, círculos de impacto no chão, tempestades persistentes e auras corporais) calculam o alcance e raio via `areaRadiusMult` (`1.0 + areaRadius + incAoe + moreAoe`) e escalonam proporcionalmente as dimensões de desenho das spritesheets no renderizador para que a hitbox física e a animação visual permaneçam sempre em sincronia 1:1.
      - **Spritesheet 16-bit com Margem de Segurança Antiderrapante (Anti-Clipping):** Gerada em `public/assets/passives/solar_corona.png` (384x64 px, 6 frames de 64x64) com folga garantida de 2 pixels em todas as bordas para evitar cortes indesejados.
      - **Integração no Sandbox de Animações (`skills_mockup.html`):** Adicionada a habilidade de aura passiva `solar_corona` na aba `PASSIVES & KEYSTONES` com renderização contínua de partículas solares.
    - **Implementação Completa da Keystone Stormcaller Apex (`The Storm Falcon` - v0.1.039 ALPHA):**
      - **Multiplicador Crítico para Magias:** Concede **+40% Critical Strike Multiplier for Spells** (`spellCritMulti: 0.4`), somando diretamente aos atributos de combate em `recalculateStats()`.
      - **Mecânica de Choque (Shock) nos Monstros:** Habilidades elétricas (como Chain Lightning) e acertos críticos mágicos aplicam o debuff de Choque nos inimigos (`shockTimer` de 3.5s). Monstros chocados recebem dano amplificado de todas as fontes.
      - **Amplificação Máxima de Choque:** Com a Keystone ativa, a eficácia do Choque escala dinamicamente até **+50% de dano sofrido** (`1.0 + m.shockEffect`), com números flutuantes de impacto elétrico em amarelo choque (`#facc15`).
      - **Feedback Visual & Ícone de Debuff:** O status de Choque é indicado diretamente pelo ícone canônico `tex_debuff_shock` na barra de vida do monstro (mantendo a tela e o monstro limpos de ruído visual desnecessário) acompanhado de números de dano amplificado em amarelo choque (`#facc15`).
    - **Implementação do Sistema Base de Energy Shield (ES - v0.1.040 ALPHA):**
      - **Afixos de Equipamento em `affixes.json`:** Adicionados os afixos `flat_energy_shield` (+15 a +45 de Energy Shield plano) e `inc_energy_shield` (+12% a +30% de aumento percentual de Energy Shield) tanto em `public/data/affixes.json` quanto sincronizado em `dist/data/affixes.json`.
      - **Estado e Cálculo com Precisão Float em `recalculateStats()`:** Integrado cálculo determinístico com suporte a bônus planos (`flat_energy_shield`, `energyShield`), aumentos percentuais (`inc_energy_shield`, `incEnergyShield`) e multiplicadores não-lineares (`moreEnergyShield`) de itens e passivas da árvore astral.
      - **Absorção de Dano no Combate:** Qualquer dano sofrido pelo jogador (ataques diretos de monstros e explosões voláteis no chão) atinge e consome primeiramente a reserva de Energy Shield antes de penetrar na vida (HP). Sofrer dano reseta o timer de recarga para `esRechargeDelay = 4.0s`.
      - **Recarga Passiva Fora de Combate:** Após 4.0 segundos consecutivos sem receber dano (`esRechargeTimer <= 0`), o Energy Shield recarrega a uma taxa constante de 20% do valor máximo por segundo (`esRechargeRate: 0.20`), sem gerar alocações de memória ou GC spikes.
      - **Overlay Visual PoE-Style no HUD:** Renderizado sobre a barra de vida tradicional no painel superior esquerdo com acabamento translúcido celestial azul (`rgba(56, 189, 248, 0.65)`) e borda superior iluminada (`rgba(186, 230, 253, 0.9)`). O texto exibe dinamicamente o status dual `HP / MaxHP | ES / MaxES`.
      - **Higienização Global de Nomes de Bases e Afixos Inteiros:** Removidos todos os sufixos brutos `#n` de todas as bases em `public/data/items.json` e `dist/data/items.json`. O gerador `ItemGenerator.ts` agora higieniza os nomes via regex e gera valores arredondados para inteiros (`Math.round`), eliminando números decimais quebrados nos itens.
      - **Formatação Correta na Tooltip (`drawItemTooltip`):** Corrigida a amostragem de `flat_energy_shield` (`+N Energy Shield`) e `inc_energy_shield` (`+N% Energy Shield`), além de exibir modificadores intrínsecos de base (`Implicit`) em ciano suave (`#38bdf8`) e rótulo claro de raridade e slot (`iLvl N  RARITY SLOT`).
      - **Integração no Painel de Atributos (`Character Vitals`):** Adicionada a linha `ENERGY SHIELD: ES / MaxES` na seção `DEFENSE` e camada translúcida celeste de Energy Shield sobre a barra de vida do painel com texto dinâmico `HP | ES`. Os atributos implícitos de base dos equipamentos agora são somados corretamente em `recalculateStats()`.
    - **Implementação Completa da Keystone Eldritch Battery (`The Storm Falcon` - v0.1.041 ALPHA):**
      - **Mecânica Central de Proteção:** O Energy Shield protege a Mana em vez da Vida. Dano sofrido de ataques e explosões vai direto para a Vida (HP) e não mais consome o Energy Shield, nem reseta o timer de recarga do ES.
      - **Gasto de Mana por Habilidades:** Ao conjurar qualquer habilidade ativa (`castSkill`), a reserva de Energy Shield é consumida primeiro para pagar o custo de Mana (`skill.manaCost`). Caso o ES seja insuficiente para cobrir o custo total, o valor restante é subtraído da Mana do jogador. A habilidade só falha se `mana + energyShield < skill.manaCost`.
      - **Recarga Passiva:** O Energy Shield continua com sua recarga passiva determinística (20%/s após 4s sem gastar ES), garantindo uma reserva contínua de recursos para magias de alto custo.
      - **Reposicionamento Visual Dinâmico no HUD e Character Vitals:** Com a Keystone alocada (`hasEldritchBattery = true`), a camada celestial azul translúcida (`rgba(56, 189, 248, 0.65)`) migra automaticamente da barra de Vida (vermelha) para a barra de Mana (azul) tanto no HUD principal quanto no painel de Character Vitals, e o rótulo de texto exibe dinamicamente `MP / MaxMP | ES / MaxES`.

69. **Expansão de Tilesets Procedurais dos Atos 1, 2 e 3 (`public/textures/maps/floors/` - v0.1.042 ALPHA):**
    - **Geração e Padronização de Sprites de Piso (16x16 Pixel Art):**
      - Criação e entrega de 12 novas texturas de piso em estilo 16-bit com canal alfa RGBA puro, perfeitamente integradas para montagem procedural nos mapas dos Atos:
        - **Ato 1 (The Forsaken Valley):**
          - `mossy_cobblestone.png`: Pavimento de lajes de pedra escura com lodo e musgo verde rastejante (#15803d, #22c55e, #84cc16).
          - `autumn_leaves.png`: Solo terroso florestal coberto por folhagens caídas de outono avermelhadas e âmbar (#b91c1c, #ea580c, #f59e0b).
          - `ruined_tiles.png`: Azulejos ancestrais e lajotas arruinadas com rachaduras profundas e bordas chanfradas em pedra desgastada (#334155, #64748b, #94a3b8).
          - `cemetery_soil.png`: Terra profanada fria com poeira tumular e fragmentos de ossos fossilizados (#27272a, #3f3f46, #cbd5e1, #ffffff).
        - **Ato 2 (The Sunken Catacombs):**
          - `toxic_mud.png`: Lamaçal lodoso e viscoso com bolsas de bioma fétido e bolhas ácidas luminescentes (#14532d, #16a34a, #84cc16, #d9f99d).
          - `sunken_tiles.png`: Lajes submersas em tom cerúleo/petróleo com refração cáustica e trincas aquáticas bioluminescentes (#042f2e, #115e59, #14b8a6, #5eead4).
          - `wet_pebbles.png`: Seixos e pedregulhos de rio encharcados com poças escuras abissais e brilho especular úmido (#0f172a, #334155, #64748b, #94a3b8, #f8fafc).
          - `rotted_planks.png`: Tábuas de píer e madeira apodrecida encharcada com pregos enferrujados, desgaste por água e lodo aderente (#1c1917, #3e271e, #78350f, #9a3412, #14532d).
        - **Ato 3 (The Molten Bastion):**
          - `ash_ground.png`: Cinzas vulcânicas escuras e solo calcinado pontilhado por brasas e fagulhas incandescentes (#18181b, #27272a, #ea580c, #f97316, #fef08a).
          - `metal_grate.png`: Grade industrial de ferro forjado sobre abismo vulcânico profundo com rebites de canto (#020617, #334155, #64748b, #94a3b8, #f1f5f9).
          - `sulfur_crust.png`: Crosta mineral e cristais de enxofre geotérmico amarelo vivo sobre fissuras de basalto escuro (#451a03, #713f12, #ca8a04, #facc15, #fef08a).
          - `molten_cracks.png`: Placas tectônicas de basalto e obsidiana partidas por fendas de magma vulcânico incandescente (#09090b, #18181b, #b91c1c, #ef4444, #facc15, #ffffff).
    - **Script Gerador Reprodutível:** Criado em `scripts/generate_new_map_tiles.cjs`, executável via Node.js nativo com encoder PNG baseado em `zlib`, garantindo reprodutibilidade matemática exata das matrizes de pixel art.

70. **Expansão de Props Decorativos dos Atos 1, 2 e 3 (`public/textures/maps/props/` - v0.1.043 ALPHA):**
    - **Criação de Doodads e Objetos de Cenário em Pixel Art (16x16 e 16x24):**
      - Entrega de 12 novos props com canal alfa transparente puro para ambientação procedural de masmorras e cenários:
        - **Ato 1 (The Forsaken Valley):** `prop_torch_post.png` (16x24), `prop_crate_wood.png` (16x16), `prop_hay_bale.png` (16x16), `prop_shrine_stone.png` (16x24).
        - **Ato 2 (The Sunken Catacombs):** `prop_dock_bollard.png` (16x16), `prop_urn_sunken.png` (16x16), `prop_toxic_mushroom.png` (16x16), `prop_ribcage_bones.png` (16x16).
        - **Ato 3 (The Molten Bastion):** `prop_anvil_iron.png` (16x16), `prop_lava_geyser.png` (16x16), `prop_crystal_sulfur.png` (16x16), `prop_chain_spire.png` (16x24).
    - **Script Gerador Reprodutível:** Implementado em `scripts/generate_new_map_props.cjs` via Node.js nativo com Buffer e `zlib`, sem dependências de terceiros.

71. **Padronização e Revisão Geral de Paredes 2.5D dos Atos 1, 2 e 3 (`public/textures/maps/walls/` - v0.1.044 ALPHA):**
    - **Arquitetura de Walls em Pixel Art 16-bit (16x24):**
      - Geração de 35 novas texturas distribuídas em 7 biomas oficiais cobrindo integralmente os 3 Atos do jogo:
        - **Ato 1 (The Forsaken Valley - `act1/`):** `fv_forest` (5 peças), `fv_town` (5 peças), `fv_stone` (5 peças).
        - **Ato 2 (The Sunken Catacombs - `act2/`):** `sc_catacombs` (5 peças), `sc_docks` (5 peças).
        - **Ato 3 (The Molten Bastion - `act3/`):** `mb_forge` (5 peças), `mb_lava` (5 peças).
      - Cada bioma contempla as 4 direções cardeais canônicas (`north`, `south`, `west`, `east`) e coluna isolada (`pillar`), com iluminação direcional 2.5D, queda frontal de 14px e detalhes temáticos calibrados (musgo, alvenaria, algas, rebites e magma).
    - **Script Gerador Reprodutível:** Implementado em `scripts/generate_all_walls.cjs` com rasterizador nativo `SimpleCanvas` e compressão zlib PNG sem dependências externas.

72. **Motor de Geração Procedural e Colisão Espacial no Jogo Principal (`ProceduralMapEngine.ts` & `GameEngine.ts` - v0.1.045 ALPHA):**
    - **Mundo Procedural RotMG 64x64 (1024x1024 px):** Substituição definitiva da arena estática 1400x1400 por mundos gerados dinamicamente via `ProceduralMapEngine` para as 24 zonas dos Atos 1, 2 e 3.
    - **Matriz de Colisão e Física Balística:**
      - A matriz de colisão (`collisionGrid: Uint8Array[4096]`) define camadas explícitas: `COLLISION_WALKABLE (0)`, `COLLISION_WALL (1)`, `COLLISION_SOLID_PROP (2)`, `COLLISION_DESTRUCTIBLE (3)` e `COLLISION_WATER (4)`.
      - Projéteis colidem e dissipam contra paredes e props estruturais (`blocksProjectiles`), mantendo travessia balística contínua sobre rios e lagos de lava.
      - Herói e monstros utilizam testes contínuos de colisão por eixo (`isWalkable`) com deslizamento suave (wall sliding) ao longo de quinas e superfícies sólidas.
    - **Spawning Seguro (`findSafeSpawnTile`):** Garante que o jogador, monstros e NPCs de vilarejos iniciem em coordenadas seguras e transitáveis.
    - **Renderização e Anti-Allocation (Zero-GC):**
      - O método `renderFloors()` executa camera culling estrito, desenhando apenas os pisos contidos no frustum de visão.
      - As paredes e props visíveis alimentam o buffer estático `propRenderList` e são ordenados no pipeline `ySortList` com ordenação por profundidade Y de alta precisão sem alocações dinâmicas no loop de renderização.
    - Versão incrementada para `v0.1.045 ALPHA`.

73. **Cidades Fixas dos Atos 1, 2 e 3 e Sub-Abas de Edição no Sandbox (`tests/map_mockup.html` & `ProceduralMapEngine.ts` - v0.1.046 ALPHA):**
    - **Layouts Autoritativos Estáticos de Hubs Seguros (64x64):**
      - Substituição da geração procedural aleatória em vilarejos por matrizes fixas gravadas em arquivos JSON (`public/data/towns/`):
        - `town_act1.json` (Oakhaven Town - Ato 1): Praça circular com santuário central, alas de alvenaria para hall de guilda, forja do ferreiro, taverna ao sul e portal de waypoint cercado por floresta.
        - `town_act2.json` (Port of Shadows - Ato 2): Refúgio portuário erguido sobre palafitas e tábuas sobre águas profundas, ancoradouros com amarras de cais, mercado e armazém das catacumbas.
        - `town_act3.json` (Iron Bastion - Ato 3): Cidadela e alta forja com grades industriais de ferro sobre abismo vulcânico, bigornas maciças, pináculos de correntes e portão de basalto negro.
    - **Sub-Abas de Edição de Cidades no Sandbox:**
      - Adicionado o seletor de modo `EDITOR MODE / SUB-ABAS` na interface do mockup comutando entre `PREFABS (1-5)` (24x24) e `CIDADES (ATOS 1-3)` (64x64).
      - Suporte a geração de base procedural como rascunho inicial (`GERAR BASE PROCEDURAL DA CIDADE`), pintura livre de blocos e props no canvas, persistência em `localStorage` (`SALVAR NO NAVEGADOR`) e exportação limpa de matrizes para JSON (`EXPORTAR CIDADE ATIVA (JSON)`).
    - **Carregamento e Cache no Motor do Jogo (`ProceduralMapEngine.ts`):**
      - O método `loadTextures()` pré-carrega assincronamente os 3 arquivos JSON de cidades na coleção `townLayouts`.
      - Ao gerar qualquer zona do tipo `town` (`zone.type === 'town'`), a engine carrega o layout exato do JSON sem aplicar ruído estocástico e reconstrói a matriz de colisão espacial autoritativa.
    - Versão incrementada para `v0.1.046 ALPHA`.

74. **Keystone Point Blank na Árvore de Passivas (`PassiveTree.ts` & `GameEngine.ts` - v0.1.047 ALPHA):**
    - **Escalonamento Dinâmico de Dano Balístico:**
      - Alocação do nó 405 na constelação *The Phantom Archer*.
      - Cálculo de modificador dinâmico em `applyMonsterDamage` baseado em `p.distanceTraveled`:
        - Projéteis a menos de 120px do ponto de disparo causam **+30% More Damage**.
        - Entre 120px e 280px, o bônus decresce suavemente de +30% até +0%.
        - Além de 280px até a distância máxima de alcance, o projétil sofre redução progressiva de até -30% Less Damage.
      - Compatível com todas as habilidades de projétil (Quick Shot, Snipe, Split Arrow, Firebolt) e sem garbage collection allocations.
75. **NPC de Teste Dummie nas Cidades (`GameEngine.ts` - v0.1.048 ALPHA):**
    - **Validação de Dano e Habilidades em Ambientes Seguros:**
      - Spawna 1 entidade de treino **Dummie** em cada uma das 3 cidades principais (Atos 1, 2 e 3).
      - Integrado à simulação autoritativa e ao sistema de detecção de acertos do `monsterPool` em modo passivo (`isDummy: true`).
      - Renderizado com o spritesheet `public/textures/npcs/dummie_Idle.png` (6 frames de 100x100px).
      - Permite atacar livremente usando o ataque básico ou qualquer habilidade ativa de projétil/área para inspecionar popups numéricos de dano e validar o efeito das passivas (incluindo o multiplicador de distância do *Point Blank*).
      - Totalmente pacífico, estacionário e imortal (`hp = maxHp = 9999999`), sem acionamento de drops ou limpezas de zona.
    - Versão incrementada para `v0.1.048 ALPHA`.

76. **DevTools: Alternador de Coordenadas de Tile no HUD (Planejado):**
    - Adição de botão de alternância na aba `DEVTOOLS` para exibir sobreposição in-game com as coordenadas de grid (`tileX`, `tileY`) do ladrilho que o jogador está pisando.
    - Ferramenta destinada a fornecer leitura precisa para o posicionamento de cada NPC nas cidades dos Atos 1, 2 e 3.

77. **Calibração de Raio de Proximidade para NPCs (`GameEngine.ts` - v0.1.049 ALPHA):**
    - Redução do raio de detecção de proximidade de 80px para 24.0px (1.5 tiles), garantindo que o aviso `[F] INTERACT` e as conversas com NPCs só ocorram quando o herói estiver em um dos 8 tiles ao redor (adjacência imediata).
    - Redução da distância de fechamento automático do balão de fala para 36.0px.
    - Versão incrementada para `v0.1.049 ALPHA`.

78. **Calibração de Tipografia e Posição dos Nomes dos NPCs (`GameEngine.ts` - v0.1.050 ALPHA):**
    - Uniformização da tipografia dos nomes dos NPCs urbanos para `getFont(4.0)`, correspondendo com a escala do Target Dummie.
    - Ajuste de elevação vertical para repousar o texto diretamente sobre a cabeça dos personagens (`npc.y - 28.0` para sprites de 32px e `npc.y - 38.0` para sprites de 100px).
    - Versão incrementada para `v0.1.050 ALPHA`.

79. **Calibração de Altura da Barra e Nome do Dummie (`GameEngine.ts` - v0.1.051 ALPHA):**
    - Rebaixamento vertical da barra de vida e insígnia `[TARGET DUMMIE]` para `m.y - 20.0px`.
    - Harmonização visual com os demais NPCs urbanos, posicionando a identificação exatamente sobre a cabeça da entidade de treino.
    - Versão incrementada para `v0.1.051 ALPHA`.

80. **Efeitos Visuais de Impacto no Dummie (`GameEngine.ts` - v0.1.052 ALPHA):**
    - Deslocamento elástico vertical sutil ao sofrer dano (`dummyHopY` via função seno com base em `hitFlash / 0.18`).
    - Versão incrementada para `v0.1.052 ALPHA`.

81. **Utilitário de Tinting de Silhueta de Sprite (`GameEngine.ts` - v0.1.053 ALPHA):**
    - Implementação de `drawTintedSprite()` para coloração de silhueta por `source-in` sem alocações dinâmicas de memória.
    - Aplicado no Dummie com flash avermelhado (`#ef4444`) estritamente sobre a forma e transparências da sprite original.
    - Versão incrementada para `v0.1.053 ALPHA`.

82. **Atualização de Nome do Dummie e Adição do Remiott (`GameEngine.ts` - v0.1.054 ALPHA):**
    - Simplificação do nome do Dummie para exibir diretamente seu identificador sem colchetes (`DUMMIE`).
    - Spawn da segunda entidade de treino, **Remiott**, posicionado nas cidades dos 3 Atos, com reações físicas e pronto para dublagem/falas futuras.
    - Versão incrementada para `v0.1.054 ALPHA`.

83. **Redesenho e Implementação da Keystone Acrobatics (`PassiveTree.ts`, `GameEngine.ts` - v0.1.055 ALPHA):**
    - Atualização do Node `id: 406` (The Phantom Archer) para conceder +15% de Chance de Esquiva de Golpes (`dodgeChance: 15`), com penalidades de 40% Menos Armadura (`lessArmor: 0.40`) e 30% Menos Escudo de Energia (`lessES: 0.30`).
    - Integração de `dodgeChance` no cálculo de atributos float de `recalculateStats()`.
    - Checagem prioritária de esquiva no ciclo de dano de monstros: som de evasão rápida (`arrow_shot`), emissão de callout visual ciano `DODGE` e anulação de dano.
    - Exibição de `DODGE CHANCE` no painel de defesa da Ficha de Personagem.
    - Versão incrementada para `v0.1.055 ALPHA`.

84. **DevTools: Botão de Reset de Nível do Personagem para o Level 1 (`GameEngine.ts` - v0.1.056 ALPHA):**
    - Adição de botão de utilitário na Coluna 3 da aba `DEVTOOLS` para redefinir o nível do herói para 1 (`level = 1`), zerar a experiência acumulada (`currentXp = 0`), redefinir a meta de XP (`nextLevelXp = 100`), limpar passivas da árvore e restaurar os atributos iniciais da classe ativa via `recalculateStats()`.
    - Persistência imediata via `saveActiveCharacterData()`.
    - Versão incrementada para `v0.1.056 ALPHA`.

85. **DevTools: Overlay de Coordenadas de Tile do Jogador no HUD (`GameEngine.ts` - v0.1.056 ALPHA):**
    - Adição de switch `TILE COORDS: [ON / OFF]` na aba `DEVTOOLS` e renderização de painel HUD no canto superior direito do jogo.
    - Exibe `TILE: [ X, Y ]`, verificação de caminhabilidade `WALKABLE: YES / NO` e coordenadas de mundo em pixels.
    - Versão incrementada para `v0.1.056 ALPHA`.

86. **Calibração de Escala dos Textos e Números Flutuantes (`GameEngine.ts` - v0.1.057 ALPHA):**
    - Redução de escala em 75% (1/4 do tamanho original): números de dano ajustados para `getFont(2.5)`, callouts (`DODGE`, `BLOCK`) para `getFont(2.8)` e `LEVEL UP!` para `getFont(3.2)`.
    - Alinhamento centralizado com sombra sutil escura e desaceleração da subida vertical para legibilidade e visual retro refinado.
    - Versão incrementada para `v0.1.057 ALPHA`.

87. **Correção de Frestas e Linhas Entre Tiles - Bleeding Seam Overlap (`ProceduralMapEngine.ts`, `GameEngine.ts` - v0.1.058 ALPHA):**
    - Aplicação de sobreposição de 1 pixel (`TILE_SIZE + 1`, 17x17px) na renderização de tiles de chão (`renderFloors`), eliminando frestas subpixel causadas por transformações contínuas de câmera e zoom.
    - Aplicação de 1px de sobreposição em paredes e props 2.5D na ordenação de profundidade Y-Sort (`propTex.width + 1`, `propTex.height + 1`).
    - Versão incrementada para `v0.1.058 ALPHA`.

88. **Correção do Bug Visual de "LEVEL UP!" Azul Espúrio (`GameEngine.ts` - v0.1.059 ALPHA):**
    - Remoção do fallback cego `else if (dn.amount === 0)` que renderizava incorretamente a string `'LEVEL UP!'` sempre que qualquer número de dano ou absorção zerado era emitido.
    - O texto `'LEVEL UP!'` passa a ser emitido com `dn.text = 'LEVEL UP!'` e cor dourada `#fde047` exclusivamente no método oficial `triggerLevelUp()`.
    - Guarda protetiva em `applyMonsterDamage()` evitando instanciação de números de dano quando `rawDamage <= 0`.
    - Versão incrementada para `v0.1.059 ALPHA`.

89. **Sistema Anti-Stuck e Desvio Inteligente de Obstáculos para Monstros (`GameEngine.ts` - v0.1.060 ALPHA):**
    - Validação de tiles seguros (`findSafeSpawnTile`) tanto no respawn contínuo de monstros comuns quanto no teleporte tático do afixo `blink`, impedindo o surgimento acidental de mobs dentro de props sólidos como árvores e pedras.
    - Raio de colisão aumentado para 12px para Mini-Bosses e chefes, compatível com a escala visual das criaturas.
    - Algoritmo de desvio tangencial de obstáculos: caso os eixos diretos para o jogador estejam obstruídos, o monstro navega pelas tangentes perpendiculares (+90° / -90°).
    - Mecanismo acumulador anti-stuck (`stuckTimer`): ativa escape lateral após 0.35s de bloqueio e desengancha a criatura para o ponto caminhável seguro mais próximo se ficar presa por 1.0s.
    - Versão incrementada para `v0.1.060 ALPHA`.

90. **Remoção de Tags Redundantes de Raridade nos Nomes de Monstros (`GameEngine.ts` - v0.1.061 ALPHA):**
    - Remoção dos prefixos textuais entre colchetes (`[BOSS] `, `[MINI-BOSS] `, `[ELITE] `, `[CHAMPION] `) no título desenhado acima da barra de HP.
    - O cabeçalho dos monstros passa a exibir unicamente o nome próprio da criatura com a cor do seu tier e com o ícone gráfico da caveira correspondente logo abaixo da barra.
    - Versão incrementada para `v0.1.061 ALPHA`.

91. **Prioridade Proativa de Contorno de Obstáculos e Visualizador de Rotas de Monstros (`GameEngine.ts` - v0.1.062 ALPHA):**
    - Implementação de sonda de lookahead antecipada (*forward probe*): os monstros verificam a presença de obstáculos antes do movimento, priorizando o contorno tangencial em arco (+90° / -90° e 45°) antes de tentar avançar em linha reta.
    - Adição do switch `MONSTER PATHS: [ON / OFF]` na Coluna 3 da aba `DEVTOOLS`: projeta linhas tracejadas em tempo real entre Mini-Bosses/Bosses e o herói (ciano quando linha direta livre, vermelha quando obstruída), com vetor de contorno ativo (seta verde) e círculo de colisão.
    - Versão incrementada para `v0.1.062 ALPHA`.

92. **Resolução de Pontos Cegos de IA com Varredura Multi-Ângulo de 8 Raios (`GameEngine.ts` - v0.1.063 ALPHA):**
    - Substituição do desvio perpendicular rígido pelo algoritmo Multi-Ray Clearance Scoring com leque de 8 raios angulares (`[±30°, ±60°, ±90°, ±120°]`).
    - Validação de passo imediato e corredor livre à frente, com pontuação ponderada por aproximação ao jogador e persistência do lado de contorno para eliminar travamentos e oscilações entre obstáculos adjacentes.
    - Suporte a passos diagonais compostos contínuos.
    - Versão incrementada para `v0.1.063 ALPHA`.

93. **Pathfinding em Grade (BFS Zero-GC) para Mini-Bosses e Chefes com Visualização Real de Rota Curva (`ProceduralMapEngine.ts`, `GameEngine.ts` - v0.1.064 ALPHA):**
    - Implementação de pathfinding em grade autoritativo via Breadth-First-Search (BFS) em `ProceduralMapEngine.findPath()` sobre a matriz de colisão 64x64 (4096 tiles).
    - Princípio estrito de Anti-Alocação Zero-GC: reaproveitamento contínuo de buffers estáticos tipados (`Uint16Array`, `Int16Array`, `Uint32Array`, `Float32Array`) com carimbo de iteração (`pathSearchIteration`), eliminando instanciação de objetos e coleta de lixo no loop de 60 FPS.
    - Navegação autônoma por waypoints para Mini-Bosses e Bosses em `GameEngine.ts`, recalculando caminhos a 4 Hz (a cada 0.25s) ou imediatamente ao colidir.
    - Atualização do visualizador de rotas do DevTools (`MONSTER PATHS: ON`): substituição da linha reta estática por uma polilinha multi-ponto dinâmica desenhada através de todos os waypoints planejados (`pathX[p]`, `pathY[p]`), demonstrando o contorno preciso dos obstáculos no mapa em tempo real com vértices destacados e linha tracejada auxiliar de obstrução.
    - Versão incrementada para `v0.1.064 ALPHA`.

94. **Travessia de Props para Mini-Bosses e Chefes - Boss Prop Phase-Through (`ProceduralMapEngine.ts`, `GameEngine.ts` - v0.1.065 ALPHA):**
    - Suporte ao parâmetro `ignoreProps` em `isWalkable()`, `findPath()` e `findSafeSpawnTile()`.
    - Mini-Bosses e Chefes passam a ignorar colisão de props estruturais decorativos (`COLLISION_SOLID_PROP` - árvores, pedras, santuários) e destrutíveis (`COLLISION_DESTRUCTIBLE`), atravessando-os livremente sem sofrer bloqueios ou desvios em arco.
    - Preservação de bloqueio estrito para bordas do mapa, paredes de masmorras (`COLLISION_WALL`) e água profunda (`COLLISION_WATER`).
    - Elimina exploits de kiting ao redor de tocos isolados e reforça a sensação de peso e imponência de criaturas de grande porte no campo aberto.
    - Versão incrementada para `v0.1.065 ALPHA`.

95. **Travessia Universal de Props e Bloqueio de Movimento do Herói em Telas e Modais (`GameEngine.ts` - v0.1.066 ALPHA):**
    - Extensão da regra de ignorar props (`COLLISION_SOLID_PROP` e `COLLISION_DESTRUCTIBLE`) para todos os monstros do jogo, unificando a inteligência artificial com o planejador em grade BFS (`mapEngine.findPath` a 4Hz) e eliminando empacamento de monstros comuns contra árvores e pedras.
    - Projeção de linhas de caminho no DevTools (`MONSTER PATHS: ON`) estendida a todos os monstros ativos.
    - Implementação de trava estrita de movimentação do jogador: se `activeView !== 'game'` (inventário, árvore de passivas, ascendências, grimório, mapa, configurações) ou se houver diálogo de NPC ativo, a leitura de teclas WASD, setas e cliques direcionais é desativada imediatamente.
    - Adicionada limpeza contínua de teclas pressionadas (`this.keys.clear()`) e cancelamento de destino (`this.targetMovePos = null`) na abertura/fechamento de modais e evento `window.blur`.
    - Versão incrementada para `v0.1.066 ALPHA`.

96. **Keystone Toxic Catalyst: Detonação de Miasma Tóxico e Proliferação de Veneno ao Morrer (`GameEngine.ts`, `scripts/generate_passive_toxic_miasma.js` - v0.1.067 ALPHA):**
    - Implementação da mecânica da Keystone `Toxic Catalyst` (nó `505`, constelação *The Night Serpent*).
    - Criação do spritesheet `public/textures/skills/toxic_miasma.png` (384x64 px, 6 frames de 64x64 px) com gás verde esmeralda corrosivo, borbulhas e esporos tóxicos em expansão circular.
    - Adição do sistema de debuff de veneno nos monstros (`poisonTimer`, `poisonDps`, `poisonTickTimer`) com números de dano em verde tóxico vívido (`#4ade80`) e ícone `tex_debuff_poison` na barra de vitais.
    - Detonação na morte de inimigos envenenados: gera a nuvem de dano contínuo de miasma no chão (`continuous_dot` por 3.0s em raio de 80px) e propaga o veneno instantaneamente a todas as criaturas vizinhas vivas.
    - Versão incrementada para `v0.1.067 ALPHA`.

97. **Rebalanceamento do Miasma Tóxico & Keystone Chaos Inoculation (`GameEngine.ts`, `PassiveTree.ts` - v0.1.068 ALPHA):**
    - **Rebalanceamento do Miasma:** Corte de 50% no dano total gerado pela explosão e névoa tóxica de `Toxic Catalyst` (`Math.max(6.0, m.poisonDps * 0.5)`).
    - **Keystone Chaos Inoculation:** Nó `506` da constelação *The Night Serpent*.
      - `maxLifeOverride = 1`: Fixa a vida máxima do herói em exatamente 1 HP (`player.maxHp = 1`, `player.hp = Math.min(player.hp, 1)`).
      - `chaosImmune = 1.0`: Imunidade total a dano de Caos/Cósmico (`player.resists.chaos = 100%`, furando o limite ordinário de 75%) e imunidade total a venenos (`playerPoisonTimer = 0`).
98. **Padronização Cósmica: Cosmic Decay (-10% Res), Cosmic Blade & Suporte a DoTs no Dummie (`SkillDatabase.ts`, `GameEngine.ts`, `PassiveTree.ts` - v0.1.069 ALPHA):**
    - **Padronização Conceitual Cósmica:**
      - Substituição completa do conceito de "Veneno/Poison" por **Cosmic Decay** (com paleta em roxo cósmico `#c084fc`).
      - Habilidade do Rogue atualizada para **`COSMIC BLADE`** (`SkillDatabase.ts`) com status `COSMIC DECAY (-10% RES) (5.00S)`.
      - Keystone 505 renomeada para **`Cosmic Catalyst`** na constelação *The Night Serpent*.
      - Efeito de solo na detonação nomeado como **`COSMIC MIASMA`** aplicando `COSMIC DECAY`.
    - **Efeito Negativo do Cosmic Decay (-10% Resistência Cósmica):**
      - Inimigos afligidos por Cosmic Decay sofrem redução de 10% na resistência a dano cósmico, aplicando um multiplicador direto de 1.10x no dano recebido por magias cósmicas.
    - **Restrição Estrita de Infecção:**
      - A infecção e o DoT só podem ser disparados por habilidades que causam dano Cósmico (`isCosmicSkill`), impedindo que magias de fogo, físico ou raio ativem o miasma indevidamente.
99. **Keystone Blood Magic: Custo de Vida em Habilidades & 15% More Life (`GameEngine.ts`, `PassiveTree.ts` - v0.1.070 ALPHA):**
    - **Keystone Blood Magic:** Nó `605` da constelação *The Blood Reaper*.
      - `bloodMagic = 1.0`: Zera a mana máxima e atual do herói (`baseMaxMana = 0`, `player.maxMana = 0`, `player.mana = 0`).
      - `moreLife = 0.15`: Concede multiplicador multiplicativo de +15% More Maximum Life sobre a vida base total (`baseMaxHp *= 1.15`).
      - **Custo de Vida nas Habilidades:** O método `castSkill()` passa a deduzir o custo diretamente da vida (`player.hp -= skill.manaCost`), com verificação de segurança estrita para impedir o lançamento caso o herói não possua vida suficiente (`player.hp <= skill.manaCost`).
      - **Feedback Visual na HUD:** As barras de mana in-game e no inventário sinalizam `'BLOOD MAGIC (0 MP)'` em vermelho vivo `#ef4444`.
100. **Sistema de Seleção Múltipla de Descarte de Itens no Inventário (`GameEngine.ts` - v0.1.071 ALPHA):**
    - **Modo Descarte com Confirmação em "Certo":**
      - Ao clicar no botão `X` da mochila, o sistema entra em `isDiscardMode = true`, e o ícone do botão transmuta para um visto verde (`#22c55e` / `#4ade80`).
      - Clicar item por item na grade da mochila alterna a seleção no conjunto `markedForDiscard`.
      - Os slots marcados utilizam a moldura oficial destacada `buttonHovered9-Slice` sem camadas vermelhas sobrepostas para máxima harmonia visual.
      - Um contador numérico amarelo no canto do botão de visto indica o total de itens marcados.
    - **Bloqueio de Itens Favoritos:**
      - Itens com a estrela de Favorito (`isLocked`) não podem ser marcados para descarte, emitindo o som `ui_reject`.
    - **Confirmação e Destruição em Lote:**
      - Clicar no botão com o visto verde destrói todos os itens marcados, emite som de impacto e encerra o modo.
      - Se nenhum item estiver marcado, clicar no visto apenas desativa o modo.
      - Fechar a mochila com `I`, pressionar `Escape` ou clicar no botão `SORT BAG` limpa a seleção e encerra o modo com segurança.
    - Versão incrementada para `v0.1.071 ALPHA`.
101. **Alinhamento e Precisão do Menu de Contexto (Clique Direito) no Inventário (`GameEngine.ts` - v0.1.072 ALPHA):**
    - **Alinhamento de Coordenadas do Satchel:** Corrigido o ponto de partida do grid em `openContextMenuAt()` de `1513, 598` para as coordenadas reais do painel `1448, 600`. Isso eliminou o desvio de 65 pixels que impedia a abertura do menu nas primeiras colunas ou selecionava o slot errado.
    - **Normalização Imediata das Coordenadas:** O listener nativo `contextmenu` agora computa as coordenadas exatas da tela a partir de `e.clientX` e `e.clientY` usando o `canvas.getBoundingClientRect()`.
    - **Restrição de Aba e Proteção de Eventos:** Restringida a abertura do menu de contexto de itens para a aba de equipamentos (`satchelTab === 'bag'`) e prevenido o fechamento indevido no evento `mousedown` ao usar o botão direito.
    - Versão incrementada para `v0.1.072 ALPHA`.
102. **Keystone Soul Reaper: Ceifa de Almas, Poeira Espectral & Dano Físico (`GameEngine.ts`, `PassiveTree.ts` - v0.1.074 ALPHA):**
    - **Mecânica da Keystone (Nó 606):** Ao abater monstros, ganha até 10 stacks temporários (`soulReaperStacks`).
    - **Escalação Estrita de Dano Físico:** Concede +1% de Dano Físico por stack (aplicando-se exclusivamente a ataques e habilidades com tag `PHYSICAL`). Habilidades mágicas e de outros elementos não recebem esse bônus.
    - **Decaimento Temporário de Stacks:** O herói perde 1 stack a cada 5 segundos contínuos sem abates (`soulReaperTimer >= 5.0`). Novos abates reiniciam o temporizador.
    - **Partículas de Poeira Sutis ao Redor do Jogador:** Esferas orbitais foram substituídas por partículas minúsculas e discretas de bruma carmesim/vermelha com centro pontual em branco puro (`#ffffff`) contornando de perto a silhueta do personagem (raio 18x22px), combinando com a identidade sanguínea de *The Blood Reaper*.
    - **Interface e HUD:** Badge de buff com o ícone `keystone_reaper` e contador de stacks ao lado dos vitais, exibindo tooltip com `+X% PHYSICAL DAMAGE` e tempo restante para o próximo decaimento.
    - Versão incrementada para `v0.1.075 ALPHA`.
103. **Silhuetas Pixel Art das 6 Constelações na Passive Tree (`PassiveTree.ts` - v0.1.076 ALPHA):**
    - **Chroma Key e Transparência Nativa:** As 6 imagens salvas na pasta `constellations/` tiveram o fundo rosa magenta (`#FF00FF`) convertido com precisão para transparência total em canal alfa PNG 512x512.
    - **Renderização Astral Sutil:** Implementado `drawConstellationSilhouettes()` em `PassiveTree.ts`. Cada constelação (Colossus, Phoenix, Storm, Windrunner, Serpent, Reaper) é renderizada em 230x230px com opacidade etérea de 50% por trás das linhas e nós da árvore, ancorada no centro de cada constelação e acompanhando dinamicamente o pan e zoom com foco no cursor.
    - Versão incrementada para `v0.1.076 ALPHA`.
104. **Ajuste de Nós Menores & Sangramento Físico em Monstros (`GameEngine.ts`, `PassiveTree.ts` - v0.1.077 ALPHA):**
    - **Nós Menores Atualizados:**
      - **104 Titan Stride:** `+25 Armor, -4% Movement Speed` (substitui o antigo *Iron Bastion*).
      - **202 Warmth Surge:** `+20 Maximum Mana, +1.5 Mana Regeneration per second` (substitui o antigo *Phoenix Tail Glow*).
      - **402 Windrunner Flow:** `+10% Increased Attack Damage` (substitui bônus antigo de evasão/crítico).
      - **601 Sanguine Rite:** `+25 Maximum Life, +10% Bleed Chance on Hit (Physical skills only)`.
    - **Efeito Negativo de Sangramento (Bleed Status):**
      - O sangramento foi implementado de forma autoritativa no motor de combate para monstros e boneco de treino (*Target Dummie*).
      - Aplicação restrita: somente acerta e causa sangramento se o ataque/habilidade for da tag `PHYSICAL` (`damageType === 'PHYSICAL'` ou golpe melee padrão sem habilidade).
      - Causa ticks de dano DoT carmesim (`#ef4444`) a cada 0.5s durante 4 segundos e projeta o ícone oficial `tex_debuff_bleed` na barra de vida do inimigo.
    - Versão incrementada para `v0.1.077 ALPHA`.
105. **Colossus Stride (-5% Move Speed) & Auditoria das Notables (`GameEngine.ts`, `PassiveTree.ts` - v0.1.078 ALPHA):**
    - **Ajuste de Penalidade de Movimento:** Nó 103 `Colossus Stride` atualizado de `+5%` para `-5% Movement Speed` (`moveSpeed: -5`).
    - **Auditoria e Conexão de Mecânicas das 6 Notables:**
      - `Colossus Stride (103)`: Aplica +15% dano físico, +60 vida e desconta 5% da velocidade.
      - `Phoenix Wing Flame (203)`: Aplica +25% dano de fogo e +15% chance de incendiar inimigos.
      - `Thunder Crest (303)`: Aplica +20% multiplicador de crítico para magias e +20% dano de feitiços (integrado para escalar dano mágico de Fogo, Frio, Raio e Cósmico).
      - `Deadeye Precision (403)`: Aplica +15% de dano em projéteis balísticos e +1 perfuração adicional (`pierceRemaining`) em todas as habilidades de projétil linear.
      - `Acidic Secretion (503)`: Aplica +15% resistência cósmica e -10% de resistência cósmica em inimigos envenenados/decaídos (`enemyChaosPen: 0.10`).
      - `Hemorrhage Surge (603)`: Aplica +35 de vida máxima e +18% de dano de sangramento (`incBleed: 0.18`) escalando diretamente o DPS de sangramento em alvos atingidos por dano físico.
    - Versão incrementada para `v0.1.078 ALPHA`.
106. **Expansão do Font Scale até 300% (`GameEngine.ts` - v0.1.079 ALPHA):**
    - `maxFontScale` aumentado de `1.5` para `3.0`.
    - Os controles `+` da aba `Settings > GRAPHICS` agora permitem expandir a tipografia até 300% para calibrar o conforto visual da fonte `CozetteVector.ttf`.
    - Versão incrementada para `v0.1.079 ALPHA`.



















