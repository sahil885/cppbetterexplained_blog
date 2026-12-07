---
title: "LNK2019 unresolved external symbol: How to Fix It in Visual Studio"
description: "Fix LNK2019 unresolved external symbol and LNK1120 in Visual Studio C++: a function with no body, a .cpp file not in the project, a mismatched signature, or a missing main."
pubDatetime: 2026-12-07T00:00:00Z
author: "Sahil"
tags: ["C++", "beginner", "errors", "visual-studio"]
draft: false
featured: false
hideMidOptin: true
faqSchema:
  - question: "What does LNK2019 unresolved external symbol mean?"
    answer: "Your code calls a function, and the compiler believed it existed because it was declared, but the linker couldn't find its body anywhere in the program. LNK1120 follows it and just counts how many were missing. The name in quotes tells you which function to look for."
  - question: "How do I fix LNK2019 in Visual Studio?"
    answer: "Find the function named in the message, then check that it has a body, that the .cpp file with the body is part of the project in Solution Explorer, and that the body's parameter types match the declaration exactly. For a missing main, check the spelling and that the file containing main is in the project."
  - question: "What is LNK2001?"
    answer: "The same problem for something other than a function call, typically a static class member that's declared inside the class but never defined outside it. Define it once in a .cpp file, or use inline static in C++17."
  - question: "What is the GCC version of LNK2019?"
    answer: "GCC says undefined reference to followed by the function's name, and ends with collect2: error: ld returned 1 exit status."
---

# LNK2019 "unresolved external symbol": How to Fix It in Visual Studio

**Short answer:** your code calls a function that was **declared** (so it compiled), but the linker can't find its **body** anywhere in the program. Read the name in quotes, then check three things: that the function has a body, that the `.cpp` file containing it is part of the project, and that the body's parameter types match the declaration exactly.

```
error LNK2019: unresolved external symbol "int __cdecl add(int,int)" (?add@@YAHHH@Z) referenced in function main
fatal error LNK1120: 1 unresolved externals
```

| Part of the message | What it tells you |
|---|---|
| `"int __cdecl add(int,int)"` | The function that's missing, with its parameter types |
| `(?add@@YAHHH@Z)` | The same name in the linker's internal form; ignore it |
| `referenced in function main` | Where it's called from |
| `LNK1120: 1 unresolved externals` | A count of missing things; fix the LNK2019 and this goes too |

GCC and MinGW report the same problem as `undefined reference to 'add(int, int)'`, followed by `collect2: error: ld returned 1 exit status`.

<!-- optin-quick error="LNK2019 unresolved external symbol" -->

---

## Compiling vs Linking

Visual Studio builds a program in two steps. First the **compiler** turns each `.cpp` file into an object file on its own; a declaration such as `int add(int a, int b);` is enough for it to accept a call to `add`. Then the **linker** joins the object files together and connects every call to a body. LNK errors come from that second step: the call is fine, but the body isn't anywhere the linker looked.

## Cause 1: A Function With No Body

```cpp
#include <iostream>

int add(int a, int b);

int main() {
    std::cout << add(2, 3) << '\n';
}
```

```
error LNK2019: unresolved external symbol "int __cdecl add(int,int)" (?add@@YAHHH@Z) referenced in function main
fatal error LNK1120: 1 unresolved externals
```

**Fix:** write the body:

```cpp
#include <iostream>

int add(int a, int b);

int main() {
    std::cout << add(2, 3) << '\n';
}

int add(int a, int b) {
    return a + b;
}
```

```
5
```

## Cause 2: The .cpp File Isn't in the Project

This is the most common cause in Visual Studio. You have `math.h` with the declaration and `math.cpp` with the body, but `math.cpp` isn't part of the project, so it's never compiled. The message is exactly the same as Cause 1.

**Fix:** in **Solution Explorer**, check that the file is listed under **Source Files**. If it isn't, right-click **Source Files** > **Add** > **Existing Item...** and choose it. A file that only exists in the folder, or is open in a tab, isn't automatically built. See [header files explained](/posts/cpp-header-files/) for how the two files fit together.

<!-- book-cta topic="compiling" placement="mid_article" -->

## Cause 3: The Body Doesn't Match the Declaration

```cpp
#include <iostream>

int add(int a, int b);

int main() {
    std::cout << add(2, 3) << '\n';
}

int add(double a, double b) {
    return a + b;
}
```

```
warning C4244: 'return': conversion from 'double' to 'int', possible loss of data
error LNK2019: unresolved external symbol "int __cdecl add(int,int)" (?add@@YAHHH@Z) referenced in function main
fatal error LNK1120: 1 unresolved externals
```

There is a body, but it's for `add(double, double)`, which C++ treats as a different function. The message shows the version it wanted: `add(int,int)`. **Fix:** make the declaration and the definition match exactly, including `const` and `&`. Copy-pasting the declaration line is the easiest way.

## Cause 4: A Member Function Declared but Not Defined

```cpp
#include <iostream>

class Player {
public:
    void greet();
};

int main() {
    Player p;
    p.greet();
}
```

```
error LNK2019: unresolved external symbol "public: void __cdecl Player::greet(void)" (?greet@Player@@QEAAXXZ) referenced in function main
fatal error LNK1120: 1 unresolved externals
```

**Fix:** define it, with the class name in front:

```cpp
#include <iostream>

class Player {
public:
    void greet();
};

void Player::greet() {
    std::cout << "Hi\n";
}

int main() {
    Player p;
    p.greet();
}
```

```
Hi
```

Forgetting the `Player::` part is a common slip: `void greet() { ... }` on its own defines an unrelated free function, and the error stays.

## Cause 5: A static Member That's Never Defined (LNK2001)

```cpp
#include <iostream>

class Counter {
public:
    static int count;
};

int main() {
    Counter::count++;
    std::cout << Counter::count << '\n';
}
```

```
error LNK2001: unresolved external symbol "public: static int Counter::count" (?count@Counter@@2HA)
fatal error LNK1120: 1 unresolved externals
```

For a variable, the code is LNK2001 rather than LNK2019, but it's the same problem. `static int count;` inside the class only declares it. **Fix:** define it once outside the class, `int Counter::count = 0;`, or since C++17 write `inline static int count = 0;` inside the class. Either way the program prints `1`. More in [the static keyword](/posts/cpp-static-keyword/).

## Cause 6: No main Function

```
MSVCRT.lib(exe_main.obj) : error LNK2019: unresolved external symbol main referenced in function "int __cdecl __scrt_common_main_seh(void)" (?__scrt_common_main_seh@@YAHXZ)
fatal error LNK1120: 1 unresolved externals
```

Here the missing symbol is `main` itself, and it's the C++ runtime looking for it. Check that it's spelled `int main()` in lowercase, and that the file containing it is in the project. If the message says `WinMain` instead, the project was created as a Windows app rather than a console app: create a new **Console App** project, or set **Linker > System > SubSystem** to **Console**.

## Quick Reference

| The message names | Usual cause | Fix |
|---|---|---|
| A function you wrote | No body, or its `.cpp` isn't in the project | Write the body; add the file to the project |
| A function, with different parameter types from your body | Declaration and definition don't match | Make them identical |
| `ClassName::function` | Member function never defined | Define `ReturnType ClassName::function(...)` |
| `ClassName::variable` (LNK2001) | static member never defined | `int ClassName::variable = 0;` or `inline static` |
| `main` or `WinMain` | No `main`, or wrong project type | `int main()`; Console subsystem |

For the GCC side of linker errors, see [undefined reference](/posts/undefined-reference-linker-errors-cpp/) and [ld returned 1 exit status](/posts/cpp-ld-returned-1-exit-status/). For other common messages, see [C++ error messages explained](/posts/cpp-error-messages/).

---

## Take Your C++ Further

<!-- book-cta topic="compiling" placement="end_cta" -->

---

## Related Articles

- [C++ Error Messages Explained](/posts/cpp-error-messages/) — the most common errors and what they mean.
- [C++ Undefined Reference Error](/posts/undefined-reference-linker-errors-cpp/) — the GCC version of this error.
- [How to Fix 'collect2: error: ld returned 1 exit status'](/posts/cpp-ld-returned-1-exit-status/) — reading GCC's linker output.
- [C++ Header Files Explained](/posts/cpp-header-files/) — declarations in headers, bodies in .cpp files.
- [How to Create a DLL in Visual Studio](/posts/cpp-dll-visual-studio/) — linking to code in another project.
