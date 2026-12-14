---
title: "How to Fix \"expression must be a modifiable lvalue\" in C++"
description: "Fix \"expression must be a modifiable lvalue\" in C++: assigning to a const, a char array or a whole array, a const member function, and || with =."
pubDatetime: 2026-12-14T00:00:00Z
author: "Sahil"
tags: ["C++", "beginner", "errors", "visual-studio"]
draft: false
featured: false
hideMidOptin: true
faqSchema:
  - question: "What does \"expression must be a modifiable lvalue\" mean?"
    answer: "The left side of = (or +=, ++ and so on) has to be something you are allowed to change. The error means it isn't: it's a const variable, a const reference, an array, a member inside a const member function, or a plain value such as the result of a calculation."
  - question: "Why can't I assign a string to a char array?"
    answer: "Arrays can't be assigned with = after they are created, so name = \"Sahil\"; fails for char name[20]. Use std::string name; instead, which can be assigned as often as you like. With a char array you would have to copy the characters with a function like strcpy."
  - question: "Why does this error appear in a const member function?"
    answer: "A member function marked const promises not to change the object, so every member is read-only inside it. If the function needs to change a member, remove const from the function."
  - question: "What is the GCC version of this error?"
    answer: "It depends on the cause. GCC says assignment of read-only variable for a const, invalid array assignment or incompatible types in assignment for arrays, and lvalue required as left operand of assignment for a plain value. Clang says cannot assign to variable with const-qualified type or array type is not assignable."
---

# How to Fix "expression must be a modifiable lvalue" in C++

**Short answer:** the thing on the **left of `=`** can't be changed. It's a `const`, an array, a member inside a `const` function, or a value rather than a variable.

An *lvalue* is something with a place in memory, the kind of thing that can appear on the left of `=`. *Modifiable* means you're allowed to change it. A `const int` is an lvalue but not a modifiable one.

This is Visual Studio's editor message. The build output and other compilers give a more specific message for each cause:

| Cause | MSVC build | GCC |
|---|---|---|
| A `const` variable | `C3892` | `assignment of read-only variable` |
| An array | `C3863: array type ... is not assignable` | `invalid array assignment` |
| A member in a `const` function | `C3490` | `assignment of member ... in read-only object` |
| A plain value | `C2106: '=': left operand must be l-value` | `lvalue required as left operand of assignment` |

<!-- optin-quick error="expression must be a modifiable lvalue" -->

---

## Cause 1: Assigning to a const Variable

```cpp
#include <iostream>

int main() {
    const int maxLives = 3;
    maxLives = 5;
    std::cout << maxLives << '\n';
}
```

```
Visual Studio editor:  expression must be a modifiable lvalue
MSVC build:            error C3892: 'maxLives': assignment to const-qualified variable of type 'const int'
GCC:                   error: assignment of read-only variable 'maxLives'
Clang:                 error: cannot assign to variable 'maxLives' with const-qualified type 'const int'
```

`const` means "this never changes after it's set", so the compiler stops you changing it. **Fix:** if the value is meant to change, drop `const` (`int lives = 3; lives = 5;` prints `5`). If it isn't, the assignment is the bug. More in [the const keyword](/posts/cpp-const-keyword/).

## Cause 2: Assigning Text to a char Array

```cpp
#include <iostream>

int main() {
    char name[20];
    name = "Sahil";
    std::cout << name << '\n';
}
```

```
Visual Studio editor:  expression must be a modifiable lvalue
MSVC build:            error C3863: array type 'char [20]' is not assignable
GCC:                   error: incompatible types in assignment of 'const char [6]' to 'char [20]'
Clang:                 error: array type 'char[20]' is not assignable
```

C++ arrays can be filled when they're created (`char name[20] = "Sahil";`) but never assigned with `=` afterwards. **Fix:** use `std::string`, which works the way you'd expect:

```cpp
#include <iostream>
#include <string>

int main() {
    std::string name;
    name = "Sahil";
    std::cout << name << '\n';   // Sahil
}
```

You could copy into the array with `strcpy`, but Visual Studio flags that with [C4996](/posts/cpp-c4996-function-may-be-unsafe/). See [string vs char array](/posts/cpp-string-vs-char-array/) for why `std::string` is the better choice.

## Cause 3: Copying One Array Into Another

```cpp
#include <iostream>

int main() {
    int a[3] = {1, 2, 3};
    int b[3];
    b = a;
    std::cout << b[0] << '\n';
}
```

```
Visual Studio editor:  expression must be a modifiable lvalue
MSVC build:            error C3863: array type 'int [3]' is not assignable
GCC:                   error: invalid array assignment
Clang:                 error: array type 'int[3]' is not assignable
```

Same rule: built-in arrays can't be assigned as a whole. **Fix:** use `std::array`, which can:

```cpp
#include <iostream>
#include <array>

int main() {
    std::array<int, 3> a = {1, 2, 3};
    std::array<int, 3> b;
    b = a;
    std::cout << b[0] << '\n';   // 1
}
```

A `std::vector` can be assigned too. More in the [std::array guide](/posts/cpp-std-array/).

<!-- book-cta topic="fundamentals" placement="mid_article" -->

## Cause 4: Changing a Member Inside a const Function

```cpp
#include <iostream>

class Counter {
    int count = 3;
public:
    void reset() const { count = 0; }
    int get() const { return count; }
};

int main() {
    Counter c;
    c.reset();
    std::cout << c.get() << '\n';
}
```

```
Visual Studio editor:  expression must be a modifiable lvalue
MSVC build:            error C3490: 'count' cannot be modified because it is being accessed through a const object
GCC:                   error: assignment of member 'Counter::count' in read-only object
Clang:                 error: cannot assign to non-static data member within const member function 'reset'
```

The `const` after `reset()` promises that the function won't change the object, so every member is read-only inside it. **Fix:** remove `const` from functions that change things: `void reset() { count = 0; }`. Now it prints `0`. Keep `const` on getters like `get()`, which only read. See [getters and setters](/posts/cpp-getters-setters/).

## Cause 5: || or && Next to a Single =

```cpp
#include <iostream>

int main() {
    int a = 1, b = 0;
    if (a == 1 || b = 2) {
        std::cout << "yes\n";
    }
}
```

```
Visual Studio editor:  expression must be a modifiable lvalue
MSVC build:            error C2106: '=': left operand must be l-value
GCC:                   error: lvalue required as left operand of assignment
Clang:                 error: expression is not assignable
```

`=` is applied last, so C++ reads this as `(a == 1 || b) = 2`. The left side is a true/false result, not a variable. **Fix:** you meant to compare, so use `==`: `if (a == 1 || b == 2)`, which prints `yes`. The [lvalue required guide](/posts/cpp-lvalue-required-left-operand/) covers more `=`-instead-of-`==` slips.

## Cause 6: A const Reference

```cpp
#include <iostream>

int main() {
    int scores[] = {70, 85, 90};
    for (const int& s : scores) {
        s += 5;
    }
    std::cout << scores[0] << '\n';
}
```

```
Visual Studio editor:  expression must be a modifiable lvalue
MSVC build:            error C3892: 's': assignment to const-qualified variable of type 'const int &'
GCC:                   error: assignment of read-only reference 's'
Clang:                 error: cannot assign to variable 's' with const-qualified type 'const int &'
```

`const int&` is a read-only view of each element. **Fix:** drop the `const` (`for (int& s : scores)`), and the program prints `75`. The same applies to a function parameter like `void addBonus(const int& points)`. If the function is meant to change the caller's variable, take `int& points`. See [range-based for loops](/posts/cpp-range-based-for-loop/) and [pass by value vs reference](/posts/cpp-pass-by-value-reference/).

## Quick Reference

| You wrote | Fix |
|---|---|
| `const int x = 3; x = 5;` | Drop `const`, or don't assign |
| `char name[20]; name = "Sahil";` | `std::string name; name = "Sahil";` |
| `int b[3]; b = a;` | `std::array<int, 3>` for both |
| `void reset() const { count = 0; }` | `void reset() { count = 0; }` |
| `if (a == 1 \|\| b = 2)` | `if (a == 1 \|\| b == 2)` |
| `for (const int& s : v) s += 5;` | `for (int& s : v)` |

---

## Take Your C++ Further

<!-- book-cta topic="fundamentals" placement="end_cta" -->

---

## Related Articles

- [C++ Error Messages Explained](/posts/cpp-error-messages/) — the most common errors and what they mean.
- [How to Fix 'lvalue required as left operand of assignment'](/posts/cpp-lvalue-required-left-operand/) — GCC's version of this error.
- [The const Keyword in C++](/posts/cpp-const-keyword/) — what const protects.
- [C++ String vs char Array](/posts/cpp-string-vs-char-array/) — why std::string can be assigned.
- [C++ std::array](/posts/cpp-std-array/) — an array you can copy with =.
- [Pass by Value vs Reference](/posts/cpp-pass-by-value-reference/) — when a function can change its argument.
