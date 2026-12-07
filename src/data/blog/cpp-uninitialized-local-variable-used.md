---
title: "C4700 uninitialized local variable used: How to Fix It in C++"
description: "Fix C4700 uninitialized local variable used in Visual Studio C++: why it's an error with SDL checks, why the value is garbage, and how to initialize totals, counters and pointers."
pubDatetime: 2026-12-07T00:00:00Z
author: "Sahil"
tags: ["C++", "beginner", "errors", "visual-studio"]
draft: false
featured: false
hideMidOptin: true
faqSchema:
  - question: "What does uninitialized local variable used mean?"
    answer: "You read a local variable before ever giving it a value. A local variable such as int total; starts with whatever happened to be in that memory, so adding to it or printing it gives a garbage result. Give it a starting value when you declare it: int total = 0;."
  - question: "Why is C4700 an error and not a warning?"
    answer: "C4700 is a warning, but new Visual Studio projects compile with SDL checks (/sdl), which turn it into an error. Turning SDL checks off only hides the bug; initializing the variable fixes it."
  - question: "Do GCC and Clang catch uninitialized variables?"
    answer: "Sometimes. With -Wall, GCC says 'total' is used uninitialized and Clang says variable 'total' is uninitialized when used here, but neither stops the build, and GCC misses some cases, such as a total updated inside a loop, unless optimization is on."
  - question: "Why isn't my variable zero by default?"
    answer: "Global and static variables start at zero, but local variables inside a function don't. Reading one before assigning it is undefined behavior: the program may print a random number, a different one each run, or crash."
---

# C4700 "uninitialized local variable used": How to Fix It in C++

**Short answer:** you read a local variable before giving it a value. A variable declared as `int total;` inside a function starts with whatever was already in that memory, so adding to it or printing it gives garbage. Give it a starting value when you declare it: `int total = 0;`.

| Where | What you see |
|---|---|
| Visual Studio (SDL checks on, the default for new projects) | `error C4700: uninitialized local variable 'total' used` |
| Visual Studio (SDL checks off) | `warning C4700: uninitialized local variable 'total' used` |
| Visual Studio editor | a green squiggle: `variable "total" is used before its value is set` |
| GCC (with `-Wall`) | `warning: 'total' is used uninitialized` |
| Clang (with `-Wall`) | `warning: variable 'total' is uninitialized when used here` |

<!-- optin-quick error="uninitialized local variable used" -->

---

## Why It's an Error in Visual Studio

C4700 is officially a warning. New Visual Studio projects compile with **SDL checks** (`/sdl`), which turn some warnings that point at real bugs, including this one, into errors, so the program won't build. Turning SDL checks off makes it a warning again, but the bug is still there: fix the variable instead. ([C4996 "may be unsafe"](/posts/cpp-c4996-function-may-be-unsafe/) is another warning SDL checks turn into an error.)

## Cause 1: A Total That Never Started at Zero

```cpp
#include <iostream>

int main() {
    int total;
    total += 5;
    std::cout << total << '\n';
}
```

```
MSVC:   error C4700: uninitialized local variable 'total' used
GCC:    warning: 'total' is used uninitialized [-Wuninitialized]
Clang:  warning: variable 'total' is uninitialized when used here [-Wuninitialized]
        note: initialize the variable 'total' to silence this warning
```

`total += 5` means "take the current value and add 5", but there is no current value yet. GCC and Clang only warn, so with them the program runs and prints whatever garbage was in memory.

**Fix:** `int total = 0;`. The program then prints `5`.

## Cause 2: A Running Sum in a Loop

```cpp
#include <iostream>

int main() {
    int sum;
    for (int i = 1; i <= 3; i++) {
        sum += i;
    }
    std::cout << sum << '\n';
}
```

```
MSVC:   error C4700: uninitialized local variable 'sum' used
Clang:  warning: variable 'sum' is uninitialized when used here [-Wuninitialized]
GCC:    (no warning at all with -Wall, unless optimization is on)
```

This is the classic version, and it's a good reason to compile with more than one tool: g++ says nothing here, so the bug can go unnoticed for a long time. **Fix:** `int sum = 0;`, and it prints `6`.

<!-- book-cta topic="memory" placement="mid_article" -->

## Cause 3: A Pointer That Points Nowhere

```cpp
#include <iostream>

int main() {
    int* p;
    *p = 5;
    std::cout << *p << '\n';
}
```

```
MSVC:   error C4700: uninitialized local variable 'p' used
GCC:    warning: 'p' is used uninitialized [-Wuninitialized]
Clang:  warning: variable 'p' is uninitialized when used here [-Wuninitialized]
```

This one is worse than a garbage number: `p` holds a random address, so `*p = 5` writes to some unknown place in memory and usually ends in a [segmentation fault](/posts/cpp-segmentation-fault/). A pointer needs something to point **at**:

```cpp
int value = 0;
int* p = &value;
*p = 5;          // value is now 5
```

If there's nothing to point at yet, start it as `int* p = nullptr;`, so a mistake fails clearly instead of silently. More in [pointers in C++](/posts/pointers-in-cpp/).

## The One Visual Studio Misses: Set Only Sometimes

```cpp
#include <iostream>

int main() {
    int score = 40;
    char grade;
    if (score >= 50) {
        grade = 'P';
    }
    std::cout << grade << '\n';
}
```

Visual Studio compiles this without a word at its default warning level, and so does GCC. Clang spots it:

```
Clang:  warning: variable 'grade' is used uninitialized whenever 'if' condition is false [-Wsometimes-uninitialized]
```

When `score` is under 50, `grade` is never set and the program prints a garbage character. **Fix:** give it a default up front, `char grade = 'F';`, so every path has a value.

## The Habit That Prevents All of These

Give every local variable a value on the line where you declare it:

```cpp
int total = 0;
double average = 0.0;
char grade = 'F';
int* p = nullptr;
std::string name;      // class types like std::string start empty on their own
```

Global and `static` variables start at zero automatically, which is why this catches people out: only local variables are left uninitialized. See [variables and data types](/posts/cpp-variables-data-types/) for the basics.

## Quick Reference

| You wrote | Fix |
|---|---|
| `int total;` then `total += ...` | `int total = 0;` |
| `int sum;` then a loop adding to it | `int sum = 0;` before the loop |
| `int* p;` then `*p = ...` | Point it at something: `int* p = &value;`, or `nullptr` |
| A variable set inside an `if` only | Give it a default when you declare it |

For other common messages, see [C++ error messages explained](/posts/cpp-error-messages/).

---

## Take Your C++ Further

<!-- book-cta topic="memory" placement="end_cta" -->

---

## Related Articles

- [C++ Error Messages Explained](/posts/cpp-error-messages/) — the most common errors and what they mean.
- [How to Fix C4996 'This function or variable may be unsafe'](/posts/cpp-c4996-function-may-be-unsafe/) — another warning SDL checks turn into an error.
- [C++ Segmentation Fault](/posts/cpp-segmentation-fault/) — what an uninitialized pointer often leads to.
- [Pointers in C++](/posts/pointers-in-cpp/) — giving a pointer something to point at.
- [C++ Variables and Data Types](/posts/cpp-variables-data-types/) — declaring and initializing variables.
