# Hemorrhage

A small, stylish bleeding problem, written in [Blood](https://blood-lang.org).

![Vesper walks a moonlit gothic street toward the first of six people who want a word](docs/screenshots/street.jpg)

You are Vesper. You have a mask, a halo that looks like a workplace injury, and half a cathedral clock
on a stick. There is one street, one yard and six locals. Kill them all, rest at the blue lantern, and
they get back up hungrier.

**This is a fun tech demo and a test of Blood, not a finished game.** It exists to find out how much 3D
action you can squeeze out of a very young language before one of you passes out.

Nothing here was drawn, scanned, recorded or downloaded. The models, textures, lettering and sound are
all made in code, each time the game starts.

| | |
|---|---|
| ![Vesper at rest, blade lowered](docs/screenshots/vesper.jpg) | ![A swing of the clock blade lands and ink flies](docs/screenshots/combat.jpg) |
| **Vesper.** Not angry, just disappointed. | **Combat.** The red stuff is on purpose. |

![The pistol going off](docs/screenshots/pistol.jpg)

**The pistol.** Fire when their weapon glints red, then step in and tear them open. Fire at any other
time and you have made a loud noise.

![The four weapons unfolded: a clock, a wing, a window and a bell](docs/screenshots/weapons.jpg)

**The armory.** Eleventh Hour, Fallen Seraph, Rose Window and Passing Bell: a clock, an angel's wing, a
window and a bell, all taken from one church. Each folds between a quick form and a long one.

## Download

Get the file for your system from [Releases](https://github.com/Dst0rtr/hemorrhage/releases).

> **Only tested on macOS**, on Apple Silicon. The Intel Mac, Windows and Linux builds are untested on
> real machines. They may run. They may clot.

| System | File | Start it |
|---|---|---|
| Mac, Apple Silicon | `macos-arm64.zip` | open `Hemorrhage.app` |
| Mac, Intel | `macos-x64.zip` | open `Hemorrhage.app` |
| Windows, 64-bit | `windows-x64.zip` | run `Hemorrhage.exe` |
| Linux, x64 or arm64 | `linux-x64.tar.gz`, `linux-arm64.tar.gz` | run `./hemorrhage` |

**On a Mac**, you need macOS 15 or newer. The app is not notarized, so macOS will refuse to open it the
first time. Dismiss the warning, go to System Settings > Privacy & Security, and choose **Open Anyway**.

**On Windows and Linux**, unpack the whole folder and keep its contents together. You need a graphics
card with Vulkan. The Linux builds need glibc 2.31 or newer.

`SHA256SUMS.txt` lists a checksum for every file, for those who test their blood before a transfusion.

## Controls

| | Keyboard and mouse | Controller |
|---|---|---|
| Move, look | WASD or arrows, mouse | sticks |
| Run | Shift | hold B / Circle, or click the left stick |
| Dodge | Space | tap B / Circle |
| Strike | left click | RB / R1 |
| Heavy strike, hold to charge | right click | RT / R2 |
| Fold or unfold the weapon | C or Tab | LB / L1 |
| Pistol | F | LT / L2 |
| Lock on | Q or middle click | click the right stick |
| Drink a blood vial | R | Y / Triangle |
| Rest at the lantern | E | A / Cross |
| Change weapon | 1 to 4 | d-pad left and right |
| Pause | Escape | Start |
| Full screen | F11 | |
| Leave | X while paused | |

Three wardrobe keys: **5 to 7** change who you play (Vesper, Rook, Cantor), **8** changes the ink, and
**9** changes how Vesper moves.

## Build it

You need Blood 0.0.22 and SDL3. Blood is pre-alpha and changes quickly, so that version matters.

1. Install [Blood](https://github.com/anomalyco/blood).
2. Install SDL3: `brew install sdl3` on a Mac, or your Linux system's SDL3 development package. On
   Windows, the first run tells you which two files to get and where to put them.
3. From this folder:

```sh
blood run tools/start.blood
```

That builds the game and starts it. The other commands:

| | |
|---|---|
| `blood test` | run the tests |
| `blood run hem.shaders.main` | rebuild the shaders (needs `glslc`, `spirv-val` and `spirv-cross`) |
| `blood run hem.play.main -- NAME start` | play a recorded game one move at a time |
| `blood run hem.release.main` | build every download, on an Apple Silicon Mac (see `tools/release.blood`) |

## Blood type

- **Blood:** all of the game code, the tests and the tools, including the ones that build the downloads.
- **GLSL:** the shaders that run on the graphics card, in `src/render/shaders`. The SPIR-V and Metal files
  in `shaders` are generated from them.
- **C, not ours:** [SDL3](https://libsdl.org), which opens the window and talks to the graphics card,
  speakers and controllers. It is the only native library the game brings with it.

There is no game engine.

## License

[MIT](LICENSE). SDL3 has its own license, which comes with every download along with the notices for
everything else inside.
