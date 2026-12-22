---
title: "How to Fix \"not a class or struct name\" in C++ (C2504)"
description: "Fix \"not a class or struct name\", C2504 and expected class-name before '{' in C++: a misspelled base class, wrong order, missing std::, or circular includes."
pubDatetime: 2026-12-22T00:00:00Z
author: "Sahil"
tags: ["C++", "beginner", "errors", "visual-studio", "OOP"]
draft: false
featured: false
hideMidOptin: true
faqSchema:
  - question: "What does \"not a class or struct name\" mean in C++?"
    answer: "In class Dog : public Animal, the name after public has to be a class C++ already knows. The error means it isn't: the name is misspelled, the class is defined further down, its header isn't included, std:: is missing, or the name is something else such as an enum."
  - question: "What is error C2504 base class undefined?"
    answer: "C2504 is Visual Studio's build error for the same problem: 'Animal': base class undefined. The full definition of the base class has to come before the class that inherits from it."
  - question: "What does expected class-name before '{' token mean?"
    answer: "That is GCC's version. It reached the { of the derived class without finding a valid base class name after the colon."
  - question: "Can I inherit from a forward-declared class?"
    answer: "No. class Animal; only announces the name. To inherit from Animal, C++ needs its full definition, so include its header or move the class above the one that uses it."
---

# How to Fix "not a class or struct name" in C++ (C2504)

**Short answer:** the name after `:` in `class Dog : public Animal` isn't a class C++ knows **at that point in the file**. Check the spelling, make sure `Animal` is defined above `Dog`, and include its header.

| Where | What you see |
|---|---|
| Visual Studio editor (red squiggle) | `not a class or struct name` |
| Visual Studio build | `C2504: 'Animal': base class undefined` |
| GCC (g++, MinGW, Code::Blocks) | `expected class-name before '{' token` |
| Clang (Xcode, macOS) | `expected class name` or `unknown class name 'Animal'` |

<!-- optin-quick error="not a class or struct name" -->

---

## Cause 1: A Typo in the Base Class Name

```cpp
class Animal {
public:
    void eat() {}
};

class Dog : public Animl {
};

int main() {
    Dog d;
}
```

```
Visual Studio editor:  not a class or struct name
MSVC build:            error C2504: 'Animl': base class undefined
GCC:                   error: expected class-name before '{' token
Clang:                 error: unknown class name 'Animl'; did you mean 'Animal'?
```

**Fix:** `public Animal`. C++ is case-sensitive too, so `animal` and `Animal` are different names.

## Cause 2: The Base Class Is Defined Further Down

```cpp
class Dog : public Animal {
};

class Animal {
public:
    void eat() {}
};

int main() {
    Dog d;
}
```

```
Visual Studio editor:  not a class or struct name
MSVC build:            error C2504: 'Animal': base class undefined
GCC:                   error: expected class-name before '{' token
Clang:                 error: expected class name
```

C++ reads a file from top to bottom, so on line 1 it has never heard of `Animal`. **Fix:** put the base class first:

```cpp
#include <iostream>

class Animal {
public:
    void eat() { std::cout << "Eating\n"; }
};

class Dog : public Animal {
};

int main() {
    Dog d;
    d.eat();   // Eating
}
```

A forward declaration isn't enough here. With only `class Animal;` above `Dog`, the editor says `incomplete type "Animal" is not allowed`, because inheriting needs the whole class. More on that in [incomplete type is not allowed](/posts/cpp-incomplete-type-is-not-allowed/).

If the classes are in separate files, `Dog.h` needs `#include "Animal.h"` at the top.

<!-- book-cta topic="oop" placement="mid_article" -->

## Cause 3: A Missing std::

```cpp
#include <iostream>

class MyError : public exception {
};

int main() {
    std::cout << "ok\n";
}
```

```
Visual Studio editor:  not a class or struct name
MSVC build:            error C2504: 'exception': base class undefined
GCC:                   error: expected class-name before '{' token
Clang:                 error: unknown class name 'exception'; did you mean 'std::exception'?
```

Standard library classes live in the `std` namespace. **Fix:** write `std::exception` and include `<exception>`. For your own error types, `std::runtime_error` is often easier, because it stores a message for you:

```cpp
#include <iostream>
#include <stdexcept>

class MyError : public std::runtime_error {
public:
    MyError() : std::runtime_error("Something went wrong") {}
};

int main() {
    try {
        throw MyError();
    } catch (const std::exception& e) {
        std::cout << e.what() << '\n';   // Something went wrong
    }
}
```

More in [exception handling](/posts/exception-handling-cpp/).

## Cause 4: Two Headers That Include Each Other

This is the one that makes no sense at first, because every include is there:

```cpp
// animal.h
#pragma once
#include "dog.h"

class Animal {
public:
    Dog* friendDog = nullptr;
};
```

```cpp
// dog.h
#pragma once
#include "animal.h"

class Dog : public Animal {
};
```

A `main.cpp` that includes `animal.h` gives:

```
Visual Studio editor:  not a class or struct name           (dog.h, line 4)
MSVC build:            error C2504: 'Animal': base class undefined
GCC:                   error: expected class-name before '{' token
Clang:                 error: expected class name
```

`animal.h` starts by pulling in `dog.h`. That tries to include `animal.h` again, but `#pragma once` skips it. So `Dog` is read before `Animal` exists.

**Fix:** break the circle. `Animal` only holds a **pointer** to a `Dog`, and a forward declaration is enough for that:

```cpp
// animal.h
#pragma once

class Dog;

class Animal {
public:
    Dog* friendDog = nullptr;
};
```

`dog.h` stays as it is, because inheriting does need the full `Animal`. See [include guards](/posts/cpp-include-guards/) for what `#pragma once` does.

## Cause 5: Inheriting From an enum

```cpp
enum Color { Red, Green };

class Paint : public Color {
};

int main() {
    Paint p;
}
```

```
Visual Studio editor:  not a class or struct name
MSVC build:            error C2569: 'Color': enum/union cannot be used as a base class
GCC:                   error: expected class-name before '{' token
Clang:                 error: base specifier must name a class
```

Only a `class` or `struct` can be a base. The same goes for `int` and other built-in types. **Fix:** make it a member instead, because a paint *has* a color: `class Paint { Color color; };`.

## Quick Reference

| Situation | Fix |
|---|---|
| The name is misspelled | Match the spelling and capitals |
| The base class is lower in the file | Move it above |
| The base class is in another file | `#include "Animal.h"` |
| Only `class Animal;` is visible | Include the full definition |
| `public exception` | `public std::exception` |
| Two headers include each other | Forward declare in the one that only needs a pointer |
| The base is an `enum` or `int` | Make it a member |

A similar message, `name followed by "::" must be a class or namespace name`, appears when you write `void Player::greet()` in a `.cpp` file that never included `Player.h`. The fix is the same: add the include.

---

## Take Your C++ Further

<!-- book-cta topic="oop" placement="end_cta" -->

---

## Related Articles

- [C++ Error Messages Explained](/posts/cpp-error-messages/) — the most common errors and what they mean.
- [C++ Inheritance](/posts/cpp-inheritance/) — base and derived classes from the start.
- [How to Fix 'incomplete type is not allowed'](/posts/cpp-incomplete-type-is-not-allowed/) — when only the name is known.
- [How to Fix 'no default constructor exists for class'](/posts/cpp-no-default-constructor-exists/) — the next error many derived classes hit.
- [C++ Include Guards](/posts/cpp-include-guards/) — how headers are kept from loading twice.
- [How to Fix 'member is inaccessible'](/posts/cpp-member-is-inaccessible/) — inheriting without `public`.
