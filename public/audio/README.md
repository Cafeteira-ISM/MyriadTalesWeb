# Áudios do Myriad Tales (Catálogo Oficial)

Todos os efeitos sonoros do jogo ficam armazenados nesta pasta (`public/audio/`) em formato `.wav` 16-bit PCM (ou `.mp3`/`.ogg`).
São acessados diretamente pelo motor de jogo através do caminho `/audio/<nome_do_arquivo>`.

---

## 1. Combate & Ataques
| Arquivo | Descrição | Onde Toca no Jogo |
| :--- | :--- | :--- |
| `slash.wav` | Corte rápido de lâmina com ruído aerodinâmico | Ataque básico do Guerreiro (Warrior) e Ladino (Rogue). |
| `blunt_hit.wav` | Impacto contundente / porrada pesada | Golpes de maça, martelo e escudos. |
| `fireball.wav` | Crepitação de fogo em aceleração | Ataque básico ou magias do Mago (Mage). |
| `arrow_shot.wav` | Disparo tenso da corda do arco e flecha | Ataque do Caçador (Hunter). |

---

## 2. Dano, Impacto & Monstros
| Arquivo | Descrição | Onde Toca no Jogo |
| :--- | :--- | :--- |
| `hit.wav` | Impacto padrão na carne/armadura | Quando qualquer ataque atinge um alvo. |
| `crit_hit.wav` | Impacto metálico afiado com reverberação | Ao causar um ataque crítico (dano em vermelho). |
| `monster_hurt.wav` | Grunhido / quebra física de monstro | Ao causar dano em monstros normais. |
| `monster_death.wav` | Queda / dissipação de monstro | Quando o HP do monstro zera. |
| `player_hurt.wav` | Grunhido de dano do herói | Quando o personagem do jogador leva dano dos monstros. |

---

## 3. Recompensas, Nível & Conquistas
| Arquivo | Descrição | Onde Toca no Jogo |
| :--- | :--- | :--- |
| `coin.wav` | Duplo tinido metálico de moedas | Ao derrotar monstros e ganhar ouro. |
| `item_rare.wav` | Brilho sonoro ascendente místico | Ao dropar equipamento Raro (amarelo). |
| `item_unique.wav` | Ressonância lendária profunda | Ao dropar item Único (marrom/laranja). |
| `level_up.wav` | Fanfarra triunfal retrô em arpeggio | Ao atingir o XP do próximo nível (`LEVEL UP!`). |
| `area_clear.wav` | Acorde solene de vitória | Ao derrotar o Mini-Boss/Chefe e liberar o próximo mapa. |

---

## 4. Interface & Consumíveis
| Arquivo | Descrição | Onde Toca no Jogo |
| :--- | :--- | :--- |
| `potion_drink.wav` | Som de poção sendo consumida | Ao usar poções de Vida ou Mana (Q, E ou cliques). |
| `ui_click.wav` | Clique seco sutil | Ao clicar em abas, botões de classe, zoom, inventário. |
| `tree_node.wav` | Ressonância celestial estelar | Ao alocar pontos na Árvore de Constelações Passivas. |

---

## Como Substituir Qualquer Som
Você pode substituir qualquer um desses arquivos por qualquer efeito sonoro próprio (seja gravado, baixado de sites como Freesound, Sonniss, ou exportado do **`tests/sfx-studio.html`**).
Basta manter o mesmo nome de arquivo e colocar aqui dentro de `public/audio/`.
