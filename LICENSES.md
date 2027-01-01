# Licenses and credits

Taccuino di Unima is free software under [GPL-3.0](LICENSE). No warranty.

## What it builds on

| Project | What for | License |
| --- | --- | --- |
| [nds-bootstrap](https://github.com/jsillick/nds-bootstrap), jsillick's branch | The program that starts the game, with a change of ours in `mod3ds/patch` | GPL-3.0 |
| [gen4-modern-wifi](https://github.com/jsillick/gen4-modern-wifi) | WPA2 Wi-Fi and the module interface (`mod3ds/module/vendor`) | GPL-3.0 |
| [PokeLua](https://github.com/Real96/PokeLua) and [NDS-Ironmon-Tracker](https://github.com/Brian0255/NDS-Ironmon-Tracker) | Memory addresses | GPL-3.0 |
| [PKHeX](https://github.com/kwsch/PKHeX) | The save format | GPL-3.0 |
| [PokéAPI](https://github.com/PokeAPI/pokeapi) | The data in `src/data/gen` | BSD-3-Clause, below |
| three.js, React, zustand, ws, d3-contour, gifuct-js | The libraries | MIT or ISC |
| Archivo and Alegreya | The typefaces | SIL Open Font License 1.1 |

### Who they build on in turn

- **nds-bootstrap** was started by [ahezard](https://github.com/ahezard) and is led by [Rocket Robz](https://github.com/RocketRobz) at [DS-Homebrew](https://github.com/DS-Homebrew/nds-bootstrap), with many [contributors](https://github.com/DS-Homebrew/nds-bootstrap#credits).
- **gen4-modern-wifi** credits Max Thomas (DSiWifi), [adlerjohn](https://github.com/adlerjohn) (gen4-wpa) and [profi200](https://github.com/profi200) (libn3ds). Some of its files are under MIT or Apache-2.0: the texts are in its `LICENSES` folder, included in the released sources.
- **PokeLua** and **NDS-Ironmon-Tracker** name the researchers and projects they started from in their own READMEs.
- The console files are built with [devkitPro](https://devkitpro.org)'s devkitARM and libnds.

None of them is involved in this project or endorses it.

## Trademarks

A non-profit fan project, not affiliated with, sponsored or approved by Nintendo, Creatures Inc., GAME FREAK inc. or The Pokémon Company, who own Pokémon and its names. The license covers the code and drawings in this repository, not their trademarks and characters.

## PokéAPI

```
Copyright (c) © 2013–2023 Paul Hallett and PokéAPI contributors (https://github.com/PokeAPI/pokeapi#contributing). Pokémon and Pokémon character names are trademarks of Nintendo.

All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

* Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.

* Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

* Neither the name of PokéAPI nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

```
