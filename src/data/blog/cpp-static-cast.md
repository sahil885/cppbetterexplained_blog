---
title: "C++ static_cast: What It Does and When to Use It"
description: "How static_cast works in C++: int to double for real division, double to int, char and int, enum class values, and why it refuses some casts that (int*) allows."
pubDatetime: 2026-12-07T00:00:00Z
author: "Sahil"
tags: ["C++", "beginner", "type-casting", "tutorial"]
draft: false
featured: false
faqSchema:
  - question: "What does static_cast do in C++?"
    answer: "It converts a value from one type to another in a way the compiler can check: int to double, double to int, char to int, an enum class to its number, and similar. The syntax is static_cast<NewType>(value). Conversions that make no sense, such as double* to int*, don't compile."
  - question: "Does static_cast round or truncate?"
    answer: "Converting a double to an int with static_cast<int> drops the fractional part, rounding toward zero: 3.99 becomes 3 and -3.99 becomes -3. Use std::round first if you want the nearest whole number."
  - question: "What is the difference between static_cast and a C-style cast?"
    answer: "A C-style cast such as (int*)&d tries every kind of conversion until one works, including dangerous ones. static_cast only does the safe, checkable conversions and refuses the rest, so mistakes become compile errors instead of strange results."
  - question: "Can static_cast remove const?"
    answer: "No. static_cast<int*>(&limit) on a const int fails to compile. Removing const needs const_cast, and changing a variable that was declared const is undefined behavior anyway."
---

# C++ static_cast: What It Does and When to Use It

**Short answer:** `static_cast<NewType>(value)` converts a value to another type in a way the compiler can check. Use it for everyday conversions: `int` to `double`, `double` to `int`, `char` to `int`, and `enum class` to its number. Conversions that make no sense don't compile, which is the point: it turns mistakes into compile errors.

```cpp
double average = static_cast<double>(total) / count;
```

---

## Why You Need It: Integer Division

The most common reason beginners reach for `static_cast`:

```cpp
#include <iostream>

int main() {
    int total = 7;
    int count = 2;

    double wrong = total / count;
    double right = static_cast<double>(total) / count;

    std::cout << wrong << '\n';
    std::cout << right << '\n';
}
```

```
3
3.5
```

`total / count` divides two `int`s, so the result is an `int` (3) **before** it's stored in the `double`. Casting one side to `double` first makes the whole division a `double` division. More in [integer division in C++](/posts/cpp-integer-division/).

## double to int: It Truncates

```cpp
#include <iostream>

int main() {
    double price = 3.99;
    double loss = -3.99;

    std::cout << static_cast<int>(price) << '\n';
    std::cout << static_cast<int>(loss) << '\n';
}
```

```
3
-3
```

The fractional part is dropped, rounding toward zero. If you want 4, round first: `static_cast<int>(std::round(price))`. See [rounding in C++](/posts/cpp-round-decimal-places/).

## char and int

```cpp
#include <iostream>

int main() {
    char letter = 'A';
    int code = 66;

    std::cout << static_cast<int>(letter) << '\n';
    std::cout << static_cast<char>(code) << '\n';
}
```

```
65
B
```

`std::cout` prints a `char` as a character and an `int` as a number, so the cast decides which you see. For turning the digit `'7'` into the number 7, see [char to int](/posts/cpp-char-to-int/).

<!-- book-cta topic="fundamentals" placement="mid_article" -->

## enum class to int and Back

An `enum class` doesn't convert to `int` on its own, which is deliberate. `static_cast` is how you ask for the number:

```cpp
#include <iostream>

enum class Color { Red, Green, Blue };

int main() {
    Color c = Color::Blue;
    std::cout << static_cast<int>(c) << '\n';

    Color next = static_cast<Color>(1);
    std::cout << (next == Color::Green) << '\n';
}
```

```
2
1
```

The values count from 0, so `Blue` is 2, and `static_cast<Color>(1)` gives `Green` (the `1` on the second line means true). More in [enum class vs enum](/posts/cpp-enum-class-vs-enum/).

## Quieting a signed/unsigned Warning

`v.size()` returns an unsigned type, so comparing it with an `int` loop counter gives a warning:

```
GCC:    warning: comparison of integer expressions of different signedness: 'int' and 'std::vector<int>::size_type' {aka 'long unsigned int'}
Clang:  warning: comparison of integers of different signs: 'int' and 'size_type' (aka 'unsigned long')
```

Casting the size makes the comparison explicit:

```cpp
#include <iostream>
#include <vector>

int main() {
    std::vector<int> scores = {90, 85, 77};
    for (int i = 0; i < static_cast<int>(scores.size()); i++) {
        std::cout << scores[i] << ' ';
    }
    std::cout << '\n';
}
```

```
90 85 77
```

Using `std::size_t i` for the counter, or a [range-based for loop](/posts/cpp-range-based-for-loop/), avoids the cast altogether. See [size_t in C++](/posts/cpp-size-t/).

## What static_cast Refuses to Do

Here's why it's better than an old C-style cast. It won't remove `const`:

```cpp
#include <iostream>

int main() {
    const int limit = 5;
    int* p = static_cast<int*>(&limit);
    *p = 10;
}
```

```
GCC:    error: invalid 'static_cast' from type 'const int*' to type 'int*'
Clang:  error: static_cast from 'const int *' to 'int *' is not allowed
MSVC:   error C2440: 'static_cast': cannot convert from 'const int *' to 'int *'
        note: Conversion loses qualifiers
```

And it won't treat one type's memory as another's:

```cpp
#include <iostream>

int main() {
    double d = 3.5;
    int* p = static_cast<int*>(&d);
    std::cout << *p << '\n';
}
```

```
GCC:    error: invalid 'static_cast' from type 'double*' to type 'int*'
Clang:  error: static_cast from 'double *' to 'int *' is not allowed
MSVC:   error C2440: 'static_cast': cannot convert from 'double *' to 'int *'
        note: Types pointed to are unrelated; conversion requires reinterpret_cast, C-style cast or parenthesized function-style cast
```

Visual Studio's note gives the game away: a C-style cast **would** compile. Write `int* p = (int*)&d;` and the same program builds with no warning, and on all three compilers prints:

```
0
```

That's the first 4 bytes of a `double` holding 3.5, read as if they were an `int`: meaningless, and undefined behavior. That's the reason to prefer `static_cast`: when a conversion is a mistake, you find out at compile time. If you really do need to look at raw memory, that's [reinterpret_cast](/posts/cpp-reinterpret-cast/)'s job.

## Quick Reference

| You want | Write | Result |
|---|---|---|
| Real division with ints | `static_cast<double>(a) / b` | `7 / 2` gives 3.5 |
| double to int | `static_cast<int>(3.99)` | 3 (truncates) |
| A char's code | `static_cast<int>('A')` | 65 |
| A code as a char | `static_cast<char>(66)` | B |
| An enum class's number | `static_cast<int>(Color::Blue)` | 2 |
| Remove const | Not with static_cast | Use `const_cast`, rarely |
| Reinterpret memory | Not with static_cast | `reinterpret_cast`, carefully |

For checking types in a class hierarchy at run time, see [static_cast vs dynamic_cast](/posts/cpp-static-cast-vs-dynamic-cast/). For all four casts side by side, see [type casting in C++](/posts/cpp-type-casting/).

---

## Take Your C++ Further

<!-- book-cta topic="fundamentals" placement="end_cta" -->

---

## Related Articles

- [C++ Type Casting Explained](/posts/cpp-type-casting/) — all four C++ casts compared.
- [static_cast vs dynamic_cast](/posts/cpp-static-cast-vs-dynamic-cast/) — casting between base and derived classes.
- [C++ reinterpret_cast](/posts/cpp-reinterpret-cast/) — the cast for raw memory.
- [Integer Division in C++](/posts/cpp-integer-division/) — why 7 / 2 is 3.
- [C++ enum class vs enum](/posts/cpp-enum-class-vs-enum/) — why enum class needs a cast.
