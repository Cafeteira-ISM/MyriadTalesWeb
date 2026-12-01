---
name: monster-sprite-creation
description: Padrão oficial para criação de sprites de monstros em Myriad Tales (estilo Grimdark Diablo 2 / 9th Dawn, 1 sprite estática 64x64 + VFX de ataque separado).
---

# Skill: Criação de Monstros & VFX de Ataque

Esta skill define o fluxo obrigatório para criar qualquer novo monstro no **Myriad Tales**.

## 1. Direção de Arte e Medidas do Monstro
- **Estilo**: Ilustração orgânica / pintura digital Grimdark (*Diablo 2* / *9th Dawn*), **nunca** pixel art 8-bit com contorno preto grosso.
- **Iluminação**: Luz principal vinda do **canto superior esquerdo**.
- **Orientação Padrão**: Sempre virado para a **esquerda** (o motor faz o flip horizontal automaticamente via `ImageRectOffset` / `ImageRectSize`).
- **Sprite Única**: `64 x 64 pixels` (`RGBA 32-bit`, fundo 100% transparente). O movimento usa **wobble + flip** diretamente no motor.
- **Alinhamento**: Centro horizontal em `x = 32` e base das patas/pés tocando `y = 56`.

## 2. Efeitos de Ataque "Por Fora" (VFX)
Em vez de animar o corpo do monstro em múltiplos frames, os ataques usam **sprites de efeito (VFX) separadas** exibidas sobre o alvo no momento do impacto:
- **Formato**: `128 x 64` (2 frames de `64x64`) ou `64 x 64` (1 frame).
- **Exemplos**: 3 cortes de garra (lobo), mordida sombria, impacto de espada, respingo tóxico (slime).
- **Vantagem**: Reutilizável entre múltiplos monstros e com leitura visual muito mais forte no combate.

## 3. Fluxo de Produção
1. Gerar a arte base em alta resolução com fundo branco sólido (sem chão ou sombra projetada) usando o subagente `image-generator`.
2. Remover o fundo branco e fazer **downscale bicúbico** (`HighQualityBicubic`) para `64x64` alinhado em `x = 32, y = 56`.
3. Validar o preview com o usuário antes de enviar para a Roblox.
4. Após aprovação: fazer upload via `upload_image`, registrar em `ReplicatedStorage.Source.Modules.AssetCatalog` (`Assets.Monsters.<nome>`) e salvar com `save_place`.
