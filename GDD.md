# Game Design Document (GDD) — Myriad Tales

## 1. Visão Geral do Projeto
- **Título**: Myriad Tales
- **Gênero**: ARPG Isométrico 2D (Inspirado em *Diablo 2* e *Mu Online*)
- **Plataforma**: Roblox (Motor Isométrico 2D customizado com `IsometricGrid` 128x64 e `World2DRenderer`)
- **Direção de Arte**: Dark Pixel Art / Fantasia Sombria com HUD modular 9-Slice e assets 100% hospedados na nuvem da Roblox (`AssetCatalog`).

---

## 2. Pilares de Gameplay
1. **Exploração por Zonas Conectadas**:
   - Uma cidade segura (Vila Inicial) conectada a áreas externas de combate por meio de **Portais Dimensionais**.
   - Mapas externos gerados proceduralmente (`MapGenerator` com auto-tiling de estradas e flora, escalando de `45x45` até `60x60` tiles).
2. **Combate e Progressão Clássica**:
   - Globo de Vida e Globo de XP circulares no HUD.
   - Sistema de inventário, equipamentos, forja, habilidades e árvore passiva.
3. **Padronização Visual**:
   - Todos os painéis e janelas reutilizam a moldura 9-Slice Dark Pixel.
   - Zero assets locais em produção (`AssetCatalog` centraliza todos os `rbxassetid://`).

---

## 3. Sistema de Portais de Transição de Área
Os portais são fendas dimensionais translúcidas e animadas (spritesheets de 8 frames em `1024x128` rodando a 10 FPS) posicionadas nas estradas para conectar a vila às áreas de caça, masmorras e eventos.

### Catálogo de Cores dos Portais (`Assets.Props.Portals`)
Cada cor de portal representa uma categoria, bioma ou nível de perigo/raridade da área de destino:

| Cor | Chave no `AssetCatalog` | Asset ID | Uso / Significado Sugerido no Jogo |
| :--- | :--- | :--- | :--- |
| **Azul (Ciano)** | `Assets.Props.Portals.Blue` | `rbxassetid://98165449641104` | **Portal Padrão de Transição** — Conexão principal da Vila Inicial para a primeira área externa (Floresta). |
| **Verde** | `Assets.Props.Portals.Green` | `rbxassetid://82086435978994` | **Áreas Naturais / Veneno** — Pântanos, florestas densas ou zonas de caça iniciais/intermediárias. |
| **Amarelo** | `Assets.Props.Portals.Yellow` | `rbxassetid://89478328666887` | **Desertos / Ruínas / Tesouro** — Zonas de expedição ou portais de recompensa/ouro. |
| **Laranja** | `Assets.Props.Portals.Orange` | `rbxassetid://86302101539600` | **Zonas de Fogo / Forja** — Áreas vulcânicas ou desafios de dificuldade elevada. |
| **Vermelho** | `Assets.Props.Portals.Red` | `rbxassetid://73780587078776` | **Chefes / Masmorras Sombrias** — Entradas de Bosses, áreas PvP ou invasões demoníacas. |
| **Anil (Índigo)** | `Assets.Props.Portals.Indigo` | `rbxassetid://125297206574651` | **Reino Arcano / Noturno** — Zonas mágicas de nível alto e torres arcanas. |
| **Violeta** | `Assets.Props.Portals.Violet` | `rbxassetid://93371136718645` | **Vazio / End-Game** — Fendas do caos, mapas corrompidos e conteúdo de fim de jogo. |
| **Rainbow (Arco-Íris)** | `Assets.Props.Portals.Rainbow` | `rbxassetid://111280229131453` | **Eventos Especiais / Secretos** — Portais raros de evento, salas secretas ou recompensas míticas. |

---

## 4. World Map & Progressão por Atos
- **Idioma Base no Jogo**: Todo texto *in-game* (cidades, áreas, monstros, itens e UI) deve ser escrito em **Inglês**, aproveitando a tradução automática nativa da Roblox.
- **Progressão estilo Diablo 2**: Derrotar o Boss final de um Ato abre o portal correspondente para o próximo Ato, enviando o jogador para a Cidade Segura da nova região.
- **Persistência dos Portais**:
  - **Portais Permanentes** (Cidade $\leftrightarrow$ Área Normal / Área Normal $\leftrightarrow$ Área Normal): Permanecem ativos no mapa após o uso.
  - **Portais de Boss (Transição de Ato)**: Spawnados ao derrotar o Boss do Ato; após o jogador atravessá-lo para a próxima cidade, o portal **desaparece**.
- **Regra de Spawn ao Chegar por Portal**:
  - Ao chegar em qualquer área através de um portal, o jogador deve nascer **na lateral do portal** (em um tile válido, caminhável e dentro dos limites do mapa — nunca em cima do portal e nunca no vazio).
- **Cidades como Checkpoints**:
  - Cada Cidade Segura funciona como checkpoint: ao morrer em qualquer área de combate, o jogador retorna automaticamente para o centro `(0, 0)` da última cidade visitada com HP e MP restaurados.

| Act | Safe Town | Biome | Portal | Areas (4 per Act) | Main Monsters & Boss |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Act 1** | **Oakhaven Village** | Temperate Forest & Ancient Ruins | **Blue** | 1. Village Road<br>2. Wolf Glade<br>3. Mushroom Woods<br>4. Forgotten Crypt (Boss) | Slimes, Shadow Wolves, Skeletons, Goblins, **Skeleton King (Boss)** |
| **Act 2** | **Mirewood Camp** | Toxic Swamp & Dense Marsh | **Green** | 1. Rotting Shore<br>2. Serpent Mire<br>3. Sunken Ruins<br>4. Hydra Lair (Boss) | Venom Frogs, Marsh Vipers, Swamp Zombies, **Venom Hydra (Boss)** |
| **Act 3** | **Solis Oasis** | Golden Desert & Sun Tombs | **Yellow** | 1. Scorching Dunes<br>2. Scarab Valley<br>3. Sun Pyramid<br>4. Pharaoh's Chamber (Boss) | Giant Scorpions, Mummies, Scarabs, **Sun Guardian (Boss)** |
| **Act 4** | **Ignis Fortress** | Volcanic Lands & Demon Forges | **Orange** | 1. Ash Slope<br>2. Magma Rivers<br>3. Demon Forge<br>4. Magma Throne (Boss) | Fire Imps, Lava Golems, Salamanders, **Forge Lord (Boss)** |
| **Act 5** | **Blood Citadel** | Cursed Lands & Dark Dungeons | **Red** | 1. Battlefields<br>2. Blood Catacombs<br>3. Profane Altar<br>4. Crimson Abyss (Boss) | Fallen Knights, Gargoyles, Lesser Demons, **Crimson Lord (Boss)** |
| **Act 6** | **Aethel Spire** | Arcane Realm & Crystal Towers | **Indigo** | 1. Starlight Bridge<br>2. Floating Library<br>3. Crystal Hall<br>4. Arcane Observatory (Boss) | Arcane Elementals, Automatons, Rogue Mages, **Void Archmage (Boss)** |
| **Act 7** | **Chaos Rift** | Dimensional Void *(End-Game)* | **Violet** | 1. Void Threshold<br>2. Corrupted Isles<br>3. Dark Nexus<br>4. Final Sanctuary (Boss) | Chaos Wraiths, Abominations, Void Knights, **Herald of Chaos (Final Boss)** |
| **Extra** | *(Drop / Event Access)* | Secret Dimension / Treasure | **Rainbow** | 1. Treasure Island<br>2. Event Arena | Gold Goblins, Mimic Chests, Event Bosses |

---

## 5. Sistema de Atributos & Combate
- **Strength**: `+2` Physical Damage por ponto.
- **Dexterity**: `+2` Distance Damage e `+0.2%` Critical Damage por ponto (não aumenta Critical Chance).
- **Intelligence**: `+2` Magic Damage, `+5` Max Mana e `+0.05/s` Mana Regen por ponto.
- **Vitality**: `+10` Max HP e `+0.05/s` HP Regen por ponto.
- **Critical Damage**: Base de `150%` (1.5x), escalando com Dexterity, itens/afixos e passivas.
- **Armor**: Reduz o dano físico recebido dos inimigos.
- **Action Speed**: Unifica velocidade de ataque e conjuração (gerado em qualquer tipo de arma).
- **Move Speed**: Velocidade de movimento (gerado exclusivamente em **Boots**).
- **Resistances (`Fire`, `Cold`, `Lightning`)**: Cap padrão máximo de **`60%`**.

---

## 6. Sistema de Itens, Afixos & Item Level (`iLvl`)
- **Item Level (`iLvl`)**: Todo item gerado recebe um `iLvl` baseado no **nível do monstro que o dropou**, escalando os valores base e a faixa de afixos.
- **Raridades**: `Normal` (sem afixos), `Magic` (1-2 afixos), `Rare` (3-4 afixos) e `Unique/Mythic` (efeitos fixos especiais).
- **Armas Corpo-a-Corpo (`Sword`, `Axe`, `Mace`)**: Base `Physical Damage`; afixos `+Physical Damage`, `+Strength`, `+Critical Chance`, `+Critical Damage`, `+Action Speed`, `Life on Hit`.
- **Armas à Distância (`Bow`, `Crossbow`)**: Base `Distance Damage`; afixos `+Distance Damage`, `+Dexterity`, `+Critical Chance`, `+Critical Damage`, `+Action Speed`.
- **Armas Mágicas (`Staff`, `Wand`)**: Base `Magic Damage`; afixos `+Magic Damage`, `+Intelligence`, `+Max Mana`, `+Mana Regen`, `+Critical Chance`, `+Action Speed`.
- **Armaduras (`Helmet`, `Armor`, `Gloves`, `Boots`, `Shield`)**: Base `Armor`; afixos `+Armor`, `+Max HP`, `+Vitality`, `+Attributes`, `+Resistances`, e `+Move Speed` (**exclusivo de Boots**).
- **Acessórios (`Ring`, `Amulet`)**: Base pode rolar qualquer afixo de acessório em valores bem reduzidos; afixos `+All Attributes`, `+Critical Chance`, `+Critical Damage`, `+Resistances`, `+HP / Mana Regen`.

---

## 7. Arquitetura Técnica de Assets
- **Módulo Central**: `ReplicatedStorage.Source.Modules.AssetCatalog`
- **Renderização**: `StarterPlayer.StarterPlayerScripts.Client.World2DRenderer`
- **Animação de Portais**: `ImageRectSize = Vector2.new(128, 128)` com avanço contínuo de `ImageRectOffset` por `RenderStepped` a 10 FPS.
