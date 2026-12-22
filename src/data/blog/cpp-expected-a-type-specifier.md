---
title: "How to Fix \"expected a type specifier\" in C++ (Visual Studio)"
description: "Fix \"expected a type specifier\" in C++: a class member like std::vector<int> v(10), new without a type, and a value where a template needs a type."
pubDatetime: 2026-12-14T00:00:00Z
author: "Sahil"
tags: ["C++", "beginner", "errors", "visual-studio"]
draft: false
featured: false
hideMidOptin: true
faqSchema:
  - question: "What does \"expected a type specifier\" mean in C++?"
    answer: "C++ expected the name of a type, such as int, std::string or a class name, and found a value instead. The most common cause is giving a class member a starting value with round brackets, like std::vector<int> values(10);, which C++ reads as the start of a function declaration."
  - question: "Why can't I write std::vector<int> v(10); inside a class?"
    answer: "Inside a class, name(...) is read as a member function declaration, so C++ expects parameter types inside the brackets and finds the number 10. Use an equals sign, as in std::vector<int> v = std::vector<int>(10);, or set the size in the constructor."
  - question: "Is std::vector<int> v{10}; the same as v(10)?"
    answer: "No. Round brackets mean ten elements, all zero. Curly braces mean a list of values, so v{10} is one element holding 10. Both compile inside a class, but they give different vectors."
  - question: "What is the GCC version of this error?"
    answer: "For a class member with round brackets, GCC says expected identifier before numeric constant, and Clang says expected parameter declarator. For new without a type, GCC says expected type-specifier before ';' token and Clang says expected a type."
---

# How to Fix "expected a type specifier" in C++ (Visual Studio)

**Short answer:** C++ wanted a **type** there (like `int`, `std::string` or a class name) and found a value. Most of the time it's a class member given a starting value with round brackets, such as `std::vector<int> values(10);`.

| Where | What you see |
|---|---|
| Visual Studio editor (red squiggle) | `expected a type specifier` |
| Visual Studio build | `C2059: syntax error: 'constant'` (or `'string'`, or `';'`) |
| GCC (g++, MinGW, Code::Blocks) | `expected identifier before numeric constant` or `expected type-specifier` |
| Clang (Xcode, macOS) | `expected parameter declarator` or `expected a type` |

<!-- optin-quick error="expected a type specifier" -->

---

## Cause 1: A Class Member Sized With Round Brackets

This is the big one. It works in `main`, so it's a surprise when it fails inside a class:

```cpp
#include <iostream>
#include <vector>

class Scores {
    std::vector<int> values(10);
public:
    int count() const { return values.size(); }
};

int main() {
    Scores s;
    std::cout << s.count() << '\n';
}
```

```
Visual Studio editor:  expected a type specifier     (line 5)
MSVC build:            error C2059: syntax error: 'constant'
GCC:                   error: expected identifier before numeric constant
                       error: expected ',' or '...' before numeric constant
Clang:                 error: expected parameter declarator
```

Inside a class, `values(...)` looks like the start of a **member function** called `values`. A function's brackets hold its parameter types, so C++ expects a type and finds `10`. The later errors about `values.size()` come from the same mistake, so fix line 5 first.

**Fix:** use `=` to give the member its starting value:

```cpp
#include <iostream>
#include <vector>

class Scores {
    std::vector<int> values = std::vector<int>(10);
public:
    int count() const { return values.size(); }
};

int main() {
    Scores s;
    std::cout << s.count() << '\n';   // 10
}
```

You can also set the size in the constructor, with `Scores() : values(10) {}`. Round brackets are fine there, because a constructor's [initializer list](/posts/cpp-initializer-list/) can't be mistaken for a declaration.

**Watch out for curly braces.** `std::vector<int> values{10};` also compiles, but it means "a vector holding the single value 10", so `count()` prints `1`, not `10`. With vectors, round brackets give a size and curly braces give a list of values. More in the [vector tutorial](/posts/cpp-vector-tutorial/).

## Cause 2: Strings and Numbers Too

The same rule applies to any member, not just vectors:

```cpp
#include <iostream>
#include <string>

class Player {
    std::string name("Hero");
    int health(100);
};
```

```
Visual Studio editor:  expected a type specifier     (lines 5 and 6)
MSVC build:            error C2059: syntax error: 'string'
                       error C2059: syntax error: 'constant'
GCC:                   error: expected identifier before string constant
Clang:                 error: expected parameter declarator
```

**Fix:** use `=` or curly braces for members. Both are fine for strings and numbers:

```cpp
class Player {
public:
    std::string name{"Hero"};
    int health = 100;
};
// p.name is "Hero", p.health is 100
```

<!-- book-cta topic="oop" placement="mid_article" -->

## Cause 3: new Without a Type

```cpp
#include <iostream>

int main() {
    int* p = new;
    *p = 5;
    std::cout << *p << '\n';
}
```

```
Visual Studio editor:  expected a type specifier
MSVC build:            error C2059: syntax error: ';'
GCC:                   error: expected type-specifier before ';' token
Clang:                 error: expected a type
```

`new` has to know what to create, so the type goes straight after it. **Fix:** `int* p = new int;`, which prints `5`. Every `new` needs a matching `delete p;` when you're done. The [new vs malloc guide](/posts/cpp-new-vs-malloc/) covers this, and [smart pointers](/posts/smart-pointers-cpp/) avoid the `delete` altogether.

This is also why naming a variable `new` causes a second error. In `std::cout << new;`, C++ reads `new` as the start of a `new` expression and asks for a type. See [expected an identifier](/posts/cpp-expected-an-identifier/).

## Cause 4: A Value Where a Template Needs a Type

```cpp
#include <vector>

int main() {
    std::vector<5> v;
}
```

```
Visual Studio editor:  expected a type specifier
MSVC build:            error C2974: 'std::vector': invalid template argument for '_Ty', type expected
GCC:                   error: type/value mismatch at argument 1 in template parameter list
Clang:                 error: template argument for template type parameter must be a type
```

The angle brackets say what **type** goes in the vector. The size goes in round brackets after the name. **Fix:** `std::vector<int> v(5);`, a vector of five `int`s. The [templates guide](/posts/cpp-templates-explained/) explains why the type goes in `< >`.

## Quick Reference

| You wrote | Fix |
|---|---|
| `std::vector<int> v(10);` inside a class | `std::vector<int> v = std::vector<int>(10);` |
| `std::string name("Hero");` inside a class | `std::string name{"Hero"};` or `= "Hero"` |
| `int health(100);` inside a class | `int health = 100;` |
| `int* p = new;` | `int* p = new int;` |
| `std::vector<5> v;` | `std::vector<int> v(5);` |

---

## Take Your C++ Further

<!-- book-cta topic="oop" placement="end_cta" -->

---

## Related Articles

- [C++ Error Messages Explained](/posts/cpp-error-messages/) — the most common errors and what they mean.
- [How to Fix 'expected an identifier'](/posts/cpp-expected-an-identifier/) — when C++ wants a name instead.
- [C++ Vector Tutorial](/posts/cpp-vector-tutorial/) — sizes, values and the round-vs-curly trap.
- [C++ Initializer Lists](/posts/cpp-initializer-list/) — setting members in the constructor.
- [C++ Classes and Objects](/posts/cpp-classes-and-objects/) — members and how to set them up.
- [C++ Templates Explained](/posts/cpp-templates-explained/) — what goes in the angle brackets.
