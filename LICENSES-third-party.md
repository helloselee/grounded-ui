# Third-party licenses

Grounded UI (`@grounded-ui/ui` and `@grounded-ui/tokens`) is released under the MIT License (see `LICENSE`; the
Grounded UI name and logo are not covered by it, see `NOTICE`).
This file lists the third-party material it bundles and the packages it depends on at runtime.

Every license below allows redistribution in an MIT-licensed project; none of the JavaScript dependencies is
copyleft. The bundled fonts use the SIL Open Font License 1.1, which allows bundling and redistributing them with
software as long as they keep their license and are not sold on their own. The license ships next to them as
`dist/fonts/OFL.txt` in `@grounded-ui/tokens`. The fonts stay under the OFL; the MIT License does not apply to them.

## Bundled assets

Files copied into the published packages.

| Asset                                                 | Source package (version range)              | License                   | Where                                | Bundled or dependency |
| ----------------------------------------------------- | ------------------------------------------- | ------------------------- | ------------------------------------ | --------------------- |
| Geist variable font (`Geist-Variable.woff2`)          | `geist` (^1.9.0, build-time dev dependency) | SIL Open Font License 1.1 | `@grounded-ui/tokens`: `dist/fonts/` | Bundled               |
| Geist Mono variable font (`GeistMono-Variable.woff2`) | `geist` (^1.9.0, build-time dev dependency) | SIL Open Font License 1.1 | `@grounded-ui/tokens`: `dist/fonts/` | Bundled               |

The `geist` npm package itself is not a dependency of the published packages. It is only a devDependency of
`@grounded-ui/tokens`, used at build time: the tokens build (`packages/tokens/scripts/build.ts`) copies the two
font files and the package's `LICENSE.txt` out of it. The published `@grounded-ui/tokens` tarball contains:

- `dist/fonts/Geist-Variable.woff2`
- `dist/fonts/GeistMono-Variable.woff2`
- `dist/fonts/OFL.txt` (byte-for-byte the `LICENSE.txt` of `geist` 1.9.2)

Fonts and the OFL:

- The fonts stay under the SIL Open Font License 1.1. The MIT License of Grounded UI does not apply to them, and
  they must always be distributed with `OFL.txt` next to them (condition 2 of the OFL).
- They may not be sold by themselves (condition 1), only together with software.
- Reserved Font Names: the `geist` license declares no Reserved Font Name after its copyright line. Even so, a
  modified version of the fonts must not be presented under a reserved name (condition 3), and the names of
  Vercel, basement.studio or the font authors must not be used to promote a modified version (condition 4).
  Grounded UI ships the font files unmodified.
- The full OFL text, with the copyright line from the `geist` license, is at the end of this file.

## Runtime dependencies

`@grounded-ui/tokens` has no runtime dependencies. `@grounded-ui/ui` depends on `@grounded-ui/tokens` (MIT,
this project) and on the packages below. Version ranges are those in `packages/ui/package.json` for direct
dependencies and peers; transitive dependencies show the version resolved at release time. None of their code
is copied into the published packages; the package manager installs them.

| Package                                  | Version range | License    | Bundled or dependency                      |
| ---------------------------------------- | ------------- | ---------- | ------------------------------------------ |
| `@date-fns/tz`                           | 1.5.0         | MIT        | Runtime dependency (transitive)            |
| `@floating-ui/core`                      | 1.8.0         | MIT        | Runtime dependency (transitive)            |
| `@floating-ui/dom`                       | 1.8.0         | MIT        | Runtime dependency (transitive)            |
| `@floating-ui/react-dom`                 | 2.1.9         | MIT        | Runtime dependency (transitive)            |
| `@floating-ui/utils`                     | 0.2.12        | MIT        | Runtime dependency (transitive)            |
| `@radix-ui/number`                       | 1.1.3         | MIT        | Runtime dependency (transitive)            |
| `@radix-ui/primitive`                    | 1.2.0         | MIT        | Runtime dependency (transitive)            |
| `@radix-ui/react-alert-dialog`           | ^1.2.1        | MIT        | Runtime dependency of @grounded-ui/ui      |
| `@radix-ui/react-arrow`                  | 1.1.17        | MIT        | Runtime dependency (transitive)            |
| `@radix-ui/react-checkbox`               | ^1.4.1        | MIT        | Runtime dependency of @grounded-ui/ui      |
| `@radix-ui/react-collection`             | 1.2.0         | MIT        | Runtime dependency (transitive)            |
| `@radix-ui/react-compose-refs`           | 1.1.5         | MIT        | Runtime dependency (transitive)            |
| `@radix-ui/react-context`                | 1.3.0         | MIT        | Runtime dependency (transitive)            |
| `@radix-ui/react-dialog`                 | ^1.3.1        | MIT        | Runtime dependency of @grounded-ui/ui      |
| `@radix-ui/react-direction`              | 1.2.0         | MIT        | Runtime dependency (transitive)            |
| `@radix-ui/react-dismissable-layer`      | 1.2.1         | MIT        | Runtime dependency (transitive)            |
| `@radix-ui/react-focus-guards`           | 1.2.0         | MIT        | Runtime dependency (transitive)            |
| `@radix-ui/react-focus-scope`            | 1.3.1         | MIT        | Runtime dependency (transitive)            |
| `@radix-ui/react-id`                     | 1.1.4         | MIT        | Runtime dependency (transitive)            |
| `@radix-ui/react-label`                  | ^2.1.17       | MIT        | Runtime dependency of @grounded-ui/ui      |
| `@radix-ui/react-popover`                | ^1.3.1        | MIT        | Runtime dependency of @grounded-ui/ui      |
| `@radix-ui/react-popper`                 | 1.4.0         | MIT        | Runtime dependency (transitive)            |
| `@radix-ui/react-portal`                 | 1.2.0         | MIT        | Runtime dependency (transitive)            |
| `@radix-ui/react-presence`               | 1.1.11        | MIT        | Runtime dependency (transitive)            |
| `@radix-ui/react-primitive`              | 2.2.0         | MIT        | Runtime dependency (transitive)            |
| `@radix-ui/react-radio-group`            | ^1.5.1        | MIT        | Runtime dependency of @grounded-ui/ui      |
| `@radix-ui/react-roving-focus`           | 1.2.1         | MIT        | Runtime dependency (transitive)            |
| `@radix-ui/react-select`                 | ^2.4.1        | MIT        | Runtime dependency of @grounded-ui/ui      |
| `@radix-ui/react-slot`                   | 1.5.0         | MIT        | Runtime dependency (transitive)            |
| `@radix-ui/react-switch`                 | ^1.4.1        | MIT        | Runtime dependency of @grounded-ui/ui      |
| `@radix-ui/react-toast`                  | ^1.3.1        | MIT        | Runtime dependency of @grounded-ui/ui      |
| `@radix-ui/react-use-callback-ref`       | 1.1.5         | MIT        | Runtime dependency (transitive)            |
| `@radix-ui/react-use-controllable-state` | 1.3.0         | MIT        | Runtime dependency (transitive)            |
| `@radix-ui/react-use-effect-event`       | 0.0.5         | MIT        | Runtime dependency (transitive)            |
| `@radix-ui/react-use-is-hydrated`        | 0.1.3         | MIT        | Runtime dependency (transitive)            |
| `@radix-ui/react-use-layout-effect`      | 1.1.4         | MIT        | Runtime dependency (transitive)            |
| `@radix-ui/react-use-rect`               | 1.1.4         | MIT        | Runtime dependency (transitive)            |
| `@radix-ui/react-use-size`               | 1.1.5         | MIT        | Runtime dependency (transitive)            |
| `@radix-ui/react-visually-hidden`        | 1.2.13        | MIT        | Runtime dependency (transitive)            |
| `@radix-ui/rect`                         | 1.1.3         | MIT        | Runtime dependency (transitive)            |
| `@types/react`                           | 19.3.3        | MIT        | Optional peer types (installed by the app) |
| `@types/react-dom`                       | 19.3.0        | MIT        | Optional peer types (installed by the app) |
| `aria-hidden`                            | 1.2.6         | MIT        | Runtime dependency (transitive)            |
| `class-variance-authority`               | ^0.7.1        | Apache-2.0 | Runtime dependency of @grounded-ui/ui      |
| `clsx`                                   | ^2.1.1        | MIT        | Runtime dependency of @grounded-ui/ui      |
| `csstype`                                | 3.2.4         | MIT        | Runtime dependency (transitive)            |
| `date-fns`                               | 4.4.0         | MIT        | Runtime dependency (transitive)            |
| `detect-node-es`                         | 1.1.0         | MIT        | Runtime dependency (transitive)            |
| `get-nonce`                              | 1.0.1         | MIT        | Runtime dependency (transitive)            |
| `lucide-react`                           | ^1.65.0       | ISC        | Runtime dependency of @grounded-ui/ui      |
| `react`                                  | ^19.0.0       | MIT        | Peer dependency (installed by the app)     |
| `react-day-picker`                       | ^10.0.2       | MIT        | Runtime dependency of @grounded-ui/ui      |
| `react-dom`                              | ^19.0.0       | MIT        | Peer dependency (installed by the app)     |
| `react-remove-scroll`                    | 2.7.2         | MIT        | Runtime dependency (transitive)            |
| `react-remove-scroll-bar`                | 2.3.8         | MIT        | Runtime dependency (transitive)            |
| `react-style-singleton`                  | 2.2.3         | MIT        | Runtime dependency (transitive)            |
| `scheduler`                              | 0.28.0        | MIT        | Runtime dependency (transitive)            |
| `tailwind-merge`                         | ^3.7.0        | MIT        | Runtime dependency of @grounded-ui/ui      |
| `tslib`                                  | 2.9.1         | 0BSD       | Runtime dependency (transitive)            |
| `use-callback-ref`                       | 1.3.3         | MIT        | Runtime dependency (transitive)            |
| `use-sidecar`                            | 1.1.3         | MIT        | Runtime dependency (transitive)            |

### Notes

- **lucide-react** (ISC) is a runtime dependency only: components import its icon components (for example the
  default `Inbox` icon of `EmptyState`) from `lucide-react`. No icon SVG path data is copied into Grounded UI:
  neither `packages/ui/src` nor the built `dist` contains any Lucide path data; the only inline SVG is the
  `Spinner`'s own circle. The icons stay in the `lucide-react` package under its license, reproduced below for
  attribution.
- **class-variance-authority** (Apache-2.0) is a runtime dependency, installed by the package manager; none of
  its code is bundled or copied into Grounded UI. Apache-2.0 is compatible with using it from an MIT-licensed
  package.
- **tslib** (0BSD) comes in through Radix UI's scroll-lock helpers.
- **react**, **react-dom** (MIT) are peer dependencies installed by your app; `@types/react` and `@types/react-dom`
  (MIT) are optional type packages.
- No dependency was found under a license that is incompatible with MIT redistribution.

## lucide-react: ISC License

Copied from the `LICENSE` file of the `lucide-react` package (version 1.82.0, the version resolved at release
time). `@grounded-ui/ui` depends on `lucide-react` at runtime and does not copy any of its files.

```text
ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

---

The following Lucide icons are derived from the Feather project:

airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out

The MIT License (MIT) (for the icons listed above)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Geist and Geist Mono: SIL Open Font License 1.1

Shipped as `dist/fonts/OFL.txt` in `@grounded-ui/tokens`, copied from the `geist` package's `LICENSE.txt`.

```text
Copyright (c) 2023 Vercel, in collaboration with basement.studio

This Font Software is licensed under the SIL Open Font License, Version 1.1.
This license is copied below, and is also available with a FAQ at:
http://scripts.sil.org/OFL

-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION AND CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
```
