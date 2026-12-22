---
title: "C++ Include Guards: #pragma once vs #ifndef (Fix C2011)"
description: "What include guards do in C++, #pragma once vs #ifndef, and how they fix redefinition errors and C2011. Plus the two problems a guard won't fix."
pubDatetime: 2026-12-22T00:00:00Z
author: "Sahil"
tags: ["C++", "beginner", "errors", "debugging"]
draft: false
featured: false
hideMidOptin: true
faqSchema:
  - question: "What is an include guard in C++?"
    answer: "A few lines in a header file that stop its contents being read twice in the same .cpp file. Without one, a class in the header can end up defined twice, which is an error."
  - question: "Should I use #pragma once or #ifndef?"
    answer: "Either works. #pragma once is one line and can't clash with another header, and GCC, Clang and Visual Studio all support it. #ifndef guards are part of the C++ standard, so they work everywhere, but every header needs its own unique name."
  - question: "How do I fix error C2011 'struct' type redefinition?"
    answer: "The header containing that struct or class is being included twice. Add #pragma once as its first line."
  - question: "Why do I still get 'multiple definition' with an include guard?"
    answer: "A guard works within one .cpp file. If a header contains a function body and two .cpp files include it, each compiles its own copy and the linker finds two. Move the body into a .cpp file, or mark the function inline."
---

# C++ Include Guards: #pragma once vs #ifndef

**Short answer:** an include guard stops a header being read twice in the same `.cpp` file. Put `#pragma once` on the first line of every header you write, and errors like `redefinition of 'struct Point'` and `C2011: 'struct' type redefinition` go away.

```cpp
#pragma once

struct Point {
    int x, y;
};
```

<!-- optin-quick error="redefinition of 'struct Point'" -->

---

## The Error Without a Guard

Three small files, no guards:

```cpp
// point.h
struct Point {
    int x, y;
};
```

```cpp
// line.h
#include "point.h"

struct Line {
    Point start, end;
};
```

```cpp
// main.cpp
#include "point.h"
#include "line.h"

int main() {
    Line l{{0, 0}, {3, 4}};
    return l.start.x;
}
```

| Where | What you see |
|---|---|
| Visual Studio editor | `class "Point" has already been defined` |
| Visual Studio build | `C2011: 'Point': 'struct' type redefinition` |
| GCC (g++, MinGW, Code::Blocks) | `redefinition of 'struct Point'` |
| Clang (Xcode, macOS) | `redefinition of 'Point'`, with the note `unguarded header; consider using #ifdef guards or #pragma once` |

`#include` is copy and paste. `main.cpp` pastes `point.h`, then pastes `line.h`, which pastes `point.h` again. The compiler sees `struct Point` twice, and a type can only be defined once.

You can't always avoid this by including less. `line.h` needs `Point`, and `main.cpp` shouldn't have to know what `line.h` includes. So the header protects itself.

## Fix 1: #pragma once

```cpp
// point.h
#pragma once

struct Point {
    int x, y;
};
```

The compiler remembers it has read this file and skips it the second time. It isn't in the C++ standard, but GCC, Clang and Visual Studio all support it. Visual Studio adds it to new header files for you.

## Fix 2: #ifndef, #define, #endif

```cpp
// point.h
#ifndef POINT_H
#define POINT_H

struct Point {
    int x, y;
};

#endif
```

`#ifndef` means "if not defined". The first time through, `POINT_H` isn't defined, so the compiler defines it and reads the struct. The second time, `POINT_H` exists, and everything down to `#endif` is skipped.

`#ifdef` is the opposite: it keeps the code only if the name **is** defined. Using it in a guard by mistake means the header is always skipped. The other uses of both are in [preprocessor directives](/posts/cpp-preprocessor-directives/).

## Which Should You Use?

| | `#pragma once` | `#ifndef` guard |
|---|---|---|
| Lines to write | 1 | 3 |
| Part of the C++ standard | No | Yes |
| Works in GCC, Clang, Visual Studio | Yes | Yes |
| Can clash with another header | No | Yes, if two share a name |

For your own projects, `#pragma once` is the simpler choice. If you join a project that already uses `#ifndef`, follow what's there. You don't need both in the same file.

<!-- book-cta topic="compiling" placement="mid_article" -->

## Trap 1: Two Headers With the Same Guard Name

This happens when you copy a header to start a new one and forget to rename the guard:

```cpp
// circle.h
#ifndef SHAPE_H
#define SHAPE_H

struct Circle { double radius; };

#endif
```

```cpp
// square.h
#ifndef SHAPE_H
#define SHAPE_H

struct Square { double side; };

#endif
```

If `main.cpp` includes both and then uses `Square`:

```
Visual Studio editor:  identifier "Square" is undefined
MSVC build:            error C2065: 'Square': undeclared identifier
GCC:                   error: 'Square' was not declared in this scope
Clang:                 error: unknown type name 'Square'
```

The include is right there and `Square` still doesn't exist. `circle.h` defined `SHAPE_H`, so all of `square.h` was skipped. **Fix:** name each guard after its file (`CIRCLE_H`, `SQUARE_H`), or use `#pragma once`, where this can't happen.

## Trap 2: Guards Don't Stop "multiple definition"

A guard works inside **one** `.cpp` file. Each `.cpp` is compiled separately and starts fresh. So if a header contains a whole function:

```cpp
// math_utils.h
#pragma once

int add(int a, int b) { return a + b; }
```

and two `.cpp` files include it, each one compiles its own `add`. The linker then finds two:

```
multiple definition of `add(int, int)'
```

**Fix:** keep only the declaration, `int add(int a, int b);`, in the header, and put the body in one `.cpp` file. For a short function, you can write `inline int add(int a, int b) { return a + b; }` in the header instead. See [inline functions](/posts/cpp-inline-functions/).

This applies to functions and global variables. Classes, structs and templates are fine to define in a header, as long as it has a guard.

## Quick Reference

| Problem | Fix |
|---|---|
| `redefinition of 'struct Point'` / `C2011` | `#pragma once` at the top of that header |
| A type is undefined although its header is included | Look for two headers with the same `#ifndef` name |
| `multiple definition of` from the linker | Move the function body to a `.cpp` file, or add `inline` |
| Two headers include each other | [Forward declare one of the classes](/posts/cpp-not-a-class-or-struct-name/) |

---

## Take Your C++ Further

<!-- book-cta topic="compiling" placement="end_cta" -->

---

## Related Articles

- [C++ Header Files Explained](/posts/cpp-header-files/) — splitting a program across files.
- [C++ Preprocessor Directives](/posts/cpp-preprocessor-directives/) — #include, #define and #ifdef.
- [How to Fix 'ld returned 1 exit status'](/posts/cpp-ld-returned-1-exit-status/) — multiple definition and other linker errors.
- [How to Fix 'not a class or struct name'](/posts/cpp-not-a-class-or-struct-name/) — what circular includes look like.
- [C++ Error Messages Explained](/posts/cpp-error-messages/) — the most common errors and what they mean.
