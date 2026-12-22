---
title: "How to Fix \"expected an identifier\" in C++ (Visual Studio)"
description: "Fix \"expected an identifier\" in C++: a keyword or number used as a name, a #define clash, Windows.h breaking std::max, and using namespace without std."
pubDatetime: 2026-12-14T00:00:00Z
author: "Sahil"
tags: ["C++", "beginner", "errors", "visual-studio"]
draft: false
featured: false
hideMidOptin: true
faqSchema:
  - question: "What does \"expected an identifier\" mean in C++?"
    answer: "C++ expected a name at that spot, such as the name of a variable, function or namespace, and found something else: a keyword like new or class, a number, or a symbol. The usual causes are a variable name that is a reserved word or starts with a digit, or a #define macro that has replaced the name with a value."
  - question: "Why does std::max give \"expected an identifier\" in Visual Studio?"
    answer: "Windows.h defines macros called min and max. When it is included, std::max(a, b) is replaced by the macro's expression, so there is no name left after std::. Put #define NOMINMAX before #include <windows.h>, or write (std::max)(a, b) with the extra brackets."
  - question: "Can a variable name start with a number in C++?"
    answer: "No. A name can contain letters, digits and underscores, but it must start with a letter or an underscore. 2ndPlace is not a valid name; secondPlace or place2 is."
  - question: "What is the GCC version of this error?"
    answer: "GCC usually says expected unqualified-id before followed by what it found, for example expected unqualified-id before numeric constant. Clang says expected unqualified-id. Visual Studio's build output usually says C2059: syntax error."
---

# How to Fix "expected an identifier" in C++ (Visual Studio)

**Short answer:** C++ wanted a **name** there (a variable, function or namespace name) and found something that can't be a name: a keyword like `new`, a number, or a value that a `#define` put in its place.

| Where | What you see |
|---|---|
| Visual Studio editor (red squiggle) | `expected an identifier` |
| Visual Studio build | `C2059: syntax error` followed by what it found |
| GCC (g++, MinGW, Code::Blocks) | `expected unqualified-id before ...` |
| Clang (Xcode, macOS) | `expected unqualified-id` |

An *identifier* is just C++'s word for a name you choose. The rules: letters, digits and underscores only, it can't start with a digit, and it can't be one of C++'s keywords.

<!-- optin-quick error="expected an identifier" -->

---

## Cause 1: A Keyword Used as a Variable Name

```cpp
#include <iostream>

int main() {
    int new = 5;
    std::cout << new << '\n';
}
```

```
Visual Studio editor:  expected an identifier        (line 4)
                       expected a type specifier     (line 5)
MSVC build:            error C2059: syntax error: 'new'
GCC:                   error: expected unqualified-id before 'new'
Clang:                 error: expected unqualified-id
```

`new` is a C++ keyword (it creates objects on the heap), so it can't be a variable name. The same goes for `class`, `delete`, `default`, `case`, `this`, `int`, `double` and the rest. Line 5 gets a second error because `new` on its own is read as the start of a `new` expression, which needs a type.

**Fix:** pick a name that isn't a keyword, like `newScore`:

```cpp
int newScore = 5;
std::cout << newScore << '\n';   // 5
```

## Cause 2: A Name That Starts With a Digit

```cpp
#include <iostream>

int main() {
    int 2ndPlace = 5;
    std::cout << 2ndPlace << '\n';
}
```

```
Visual Studio editor:  expected an identifier
MSVC build:            error C2059: syntax error: 'user-defined literal'
GCC:                   error: expected unqualified-id before numeric constant
Clang:                 error: expected unqualified-id
```

Anything that starts with a digit is read as a number, so `2ndPlace` looks like the number `2` with `ndPlace` stuck on the end. **Fix:** start with a letter, as in `secondPlace` or `place2`. The same rule applies to `enum` values, so `enum Color { Red, 3Blue };` gets the same error. More naming rules are in [variables and data types](/posts/cpp-variables-data-types/).

## Cause 3: A #define With the Same Name

```cpp
#include <iostream>

#define SIZE 10

int main() {
    int SIZE = 5;
    std::cout << SIZE << '\n';
}
```

```
Visual Studio editor:  expected an identifier        (line 6)
MSVC build:            error C2059: syntax error: 'constant'
GCC:                   error: expected unqualified-id before numeric constant
                       note: in expansion of macro 'SIZE'
Clang:                 error: expected unqualified-id
                       note: expanded from macro 'SIZE'
```

`#define` is a blind find-and-replace that happens before the compiler reads your code. Every `SIZE` becomes `10`, so line 6 turns into `int 10 = 5;`. The "constant" and "macro" in the build messages give it away.

**Fix:** use a different name, and prefer `constexpr` over `#define` for constants. A `constexpr` follows normal scope rules and can't replace names behind your back:

```cpp
#include <iostream>

constexpr int SIZE = 10;

int main() {
    int size = 5;
    std::cout << size << ' ' << SIZE << '\n';   // 5 10
}
```

See [preprocessor directives](/posts/cpp-preprocessor-directives/) and [const vs constexpr](/posts/cpp-const-vs-constexpr/) for more.

<!-- book-cta topic="fundamentals" placement="mid_article" -->

## Cause 4: Windows.h and std::max or std::min

This is cause 3 again, but the `#define` is hidden in a Windows header:

```cpp
#include <windows.h>
#include <algorithm>
#include <iostream>

int main() {
    int a = 3, b = 7;
    std::cout << std::max(a, b) << '\n';
}
```

```
Visual Studio editor:  expected an identifier
MSVC build:            error C2589: '(': illegal token on right side of '::'
                       error C2593: 'operator <<' is ambiguous
```

`<windows.h>` defines macros called `min` and `max`. They replace `max(a, b)` with a bracketed expression, which leaves `std::` with no name after it. MinGW's g++ compiled this same example without complaint when I tested it, so you'll mostly see this one in Visual Studio.

**Fix 1:** tell Windows.h not to define them. The `#define` has to come **before** the include:

```cpp
#define NOMINMAX
#include <windows.h>
#include <algorithm>
#include <iostream>

int main() {
    int a = 3, b = 7;
    std::cout << std::max(a, b) << '\n';   // 7
}
```

**Fix 2:** if you can't change the include order, wrap the name in brackets. A function-like macro only expands when its name is followed directly by `(`:

```cpp
std::cout << (std::max)(a, b) << '\n';   // 7
```

To fix it for a whole Visual Studio project, add `NOMINMAX` under Project Properties → C/C++ → Preprocessor → Preprocessor Definitions.

## Cause 5: using namespace Without a Name

```cpp
#include <iostream>
using namespace;

int main() {
    std::cout << "Hi\n";
}
```

```
Visual Studio editor:  expected an identifier
MSVC build:            error C2760: syntax error: ';' was unexpected here; expected 'id-expression'
GCC:                   error: expected identifier before ';' token
Clang:                 error: expected namespace name
```

`using namespace` needs the name of the namespace. **Fix:** `using namespace std;`. Whether you should use that line at all is covered in [using namespace std explained](/posts/cpp-using-namespace-std/).

A stray comma does the same thing. In `int a = 1, ;` the comma promises another variable name, and the semicolon arrives instead.

## Quick Reference

| You wrote | Fix |
|---|---|
| `int new = 5;` | Not a keyword: `int newScore = 5;` |
| `int 2ndPlace;` | Start with a letter: `int secondPlace;` |
| `#define SIZE 10` then `int SIZE` | Rename, or use `constexpr` instead of `#define` |
| `std::max(a, b)` with `<windows.h>` | `#define NOMINMAX` first, or `(std::max)(a, b)` |
| `using namespace;` | `using namespace std;` |
| `int a = 1, ;` | Remove the extra comma |

If the squiggle says `identifier "x" is undefined` instead, the name is valid but C++ can't find it. That's covered in [identifier is undefined](/posts/cpp-identifier-is-undefined/).

---

## Take Your C++ Further

<!-- book-cta topic="fundamentals" placement="end_cta" -->

---

## Related Articles

- [C++ Error Messages Explained](/posts/cpp-error-messages/) — the most common errors and what they mean.
- [How to Fix 'expected a type specifier'](/posts/cpp-expected-a-type-specifier/) — the error that often follows this one.
- [How to Fix 'identifier is undefined'](/posts/cpp-identifier-is-undefined/) — a valid name C++ can't find.
- [C++ Preprocessor Directives](/posts/cpp-preprocessor-directives/) — how #define replaces text.
- [const vs constexpr in C++](/posts/cpp-const-vs-constexpr/) — constants without macros.
- [C++ Variables and Data Types](/posts/cpp-variables-data-types/) — naming rules and types.
