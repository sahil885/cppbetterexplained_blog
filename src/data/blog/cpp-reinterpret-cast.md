---
title: "C++ reinterpret_cast: What It Does and When (Not) to Use It"
description: "reinterpret_cast in C++ explained: an object's raw bytes, pointers to integers and back, why reading a float through an int* is wrong, and bit_cast instead."
pubDatetime: 2026-12-07T00:00:00Z
author: "Sahil"
tags: ["C++", "pointers", "type-casting", "tutorial"]
draft: false
featured: false
faqSchema:
  - question: "What does reinterpret_cast do in C++?"
    answer: "It tells the compiler to treat a pointer (or a pointer-sized integer) as a different type without changing any bits. It doesn't convert values the way static_cast does; it only changes how the same memory is looked at."
  - question: "When should I use reinterpret_cast?"
    answer: "Rarely: to look at an object's raw bytes through an unsigned char*, std::byte* or char*, to store a pointer in a std::uintptr_t, or when an API hands you memory as the wrong pointer type. For everyday conversions use static_cast."
  - question: "Is it safe to read a float through an int* made with reinterpret_cast?"
    answer: "No. Reading an object through a pointer to an unrelated type is undefined behavior, and optimizing compilers can produce wrong results. Copy the bits with std::memcpy, or use std::bit_cast in C++20."
  - question: "What is the difference between static_cast and reinterpret_cast?"
    answer: "static_cast converts a value to another type safely, such as 3.9 to 3. reinterpret_cast keeps the bits and changes how they're interpreted. static_cast refuses unrelated pointer types; reinterpret_cast allows them, which is why it needs care."
---

# C++ reinterpret_cast: What It Does and When (Not) to Use It

**Short answer:** `reinterpret_cast` makes the compiler look at the **same bits** as a different type, usually a pointer to one type treated as a pointer to another. It doesn't convert anything. Use it to inspect raw bytes, or to store a pointer as an integer. For converting values, use [static_cast](/posts/cpp-static-cast/). To reinterpret a `float`'s bits as an integer, use `std::memcpy` or C++20's `std::bit_cast`, not a cast.

---

## static_cast Converts, reinterpret_cast Reinterprets

`static_cast<int>(3.9)` produces a new value, 3. `reinterpret_cast` never produces a new value: it takes an address and says "pretend what's here is a different type". That's why `static_cast` refuses to turn an `int*` into an `unsigned char*`:

```cpp
int main() {
    int n = 0x01020304;
    unsigned char* bytes = static_cast<unsigned char*>(&n);
}
```

```
GCC:    error: invalid 'static_cast' from type 'int*' to type 'unsigned char*'
Clang:  error: static_cast from 'int *' to 'unsigned char *' is not allowed
MSVC:   error C2440: 'static_cast': cannot convert from 'int *' to 'unsigned char *'
        note: Types pointed to are unrelated; conversion requires reinterpret_cast, C-style cast or parenthesized function-style cast
```

## Use 1: Looking at an Object's Bytes

Viewing any object as a sequence of bytes is the classic, allowed use:

```cpp
#include <iostream>

int main() {
    int n = 0x01020304;
    unsigned char* bytes = reinterpret_cast<unsigned char*>(&n);

    for (int i = 0; i < 4; i++) {
        std::cout << static_cast<int>(bytes[i]) << ' ';
    }
    std::cout << '\n';
}
```

```
4 3 2 1
```

The number was written as `01 02 03 04`, but memory holds it backwards: the lowest byte comes first. That's called **little-endian**, and it's how x86 and most ARM computers store numbers. Reading through `unsigned char*`, `char*` or `std::byte*` is always allowed; other pointer types aren't, as Use 3 shows.

<!-- book-cta topic="pointers" placement="mid_article" -->

## Use 2: A Pointer as a Number, and Back

`std::uintptr_t` from `<cstdint>` is an integer type big enough to hold an address:

```cpp
#include <cstdint>
#include <iostream>

int main() {
    int n = 42;
    std::uintptr_t address = reinterpret_cast<std::uintptr_t>(&n);
    int* back = reinterpret_cast<int*>(address);

    std::cout << (back == &n) << ' ' << *back << '\n';
}
```

```
1 42
```

Converting a pointer to `std::uintptr_t` and back gives you the same pointer. This is useful for printing or hashing addresses, or for low-level code that checks alignment.

## The Trap: Reading a float Through an int*

It's tempting to write `*reinterpret_cast<std::uint32_t*>(&f)` to see a `float`'s bits. It compiles, but it's **undefined behavior**: C++ only lets you read an object through its own type or through a byte type. Optimizing compilers rely on that rule, and code that breaks it can give wrong answers only in release builds.

The safe ways copy the bits instead:

```cpp
#include <bit>
#include <cstdint>
#include <cstring>
#include <iostream>

int main() {
    float f = 1.0f;

    std::uint32_t a;
    std::memcpy(&a, &f, sizeof a);

    std::uint32_t b = std::bit_cast<std::uint32_t>(f);

    std::cout << std::hex << a << ' ' << b << '\n';
}
```

```
3f800000 3f800000
```

`0x3f800000` is how 1.0 is stored as a `float`. `std::memcpy` works in any C++ version, and with optimization on, compilers usually turn it into a single move instruction. `std::bit_cast` (C++20, from `<bit>`) is the modern one-liner. Because a float is stored this way, most decimal values can't be held exactly; see [comparing floating-point numbers](/posts/cpp-float-comparison/) for what that means in practice.

## What reinterpret_cast Won't Do

It won't remove `const`:

```cpp
int main() {
    const int limit = 5;
    int* p = reinterpret_cast<int*>(&limit);
}
```

```
GCC:    error: 'reinterpret_cast' from type 'const int*' to type 'int*' casts away qualifiers
Clang:  error: reinterpret_cast from 'const int *' to 'int *' casts away qualifiers
MSVC:   error C2440: 'reinterpret_cast': cannot convert from 'const int *' to 'int *'
        note: Conversion loses qualifiers
```

And it won't convert ordinary values, like `double` to `int`:

```cpp
int main() {
    double d = 2.5;
    int i = reinterpret_cast<int>(d);
}
```

```
GCC:    error: invalid cast from type 'double' to type 'int'
Clang:  error: reinterpret_cast from 'double' to 'int' is not allowed
MSVC:   error C2440: 'reinterpret_cast': cannot convert from 'double' to 'int'
        note: Conversion is a valid standard conversion, which can be performed implicitly or by use of static_cast, C-style cast or function-style cast
```

Visual Studio's note says it: that's a job for `static_cast`.

## Quick Reference

| You want | Use |
|---|---|
| Convert a value (3.9 to 3, 'A' to 65) | `static_cast` |
| Look at an object's bytes | `reinterpret_cast<unsigned char*>(&obj)` |
| Store an address as a number | `reinterpret_cast<std::uintptr_t>(ptr)` |
| A float's bits as an integer | `std::memcpy` or `std::bit_cast` (C++20) |
| Remove const | `const_cast`, and only if the object wasn't declared const |
| Cast between classes in a hierarchy | `static_cast` or `dynamic_cast` |

If you find yourself using `reinterpret_cast` outside low-level code, there's usually a safer way. See [type casting in C++](/posts/cpp-type-casting/) for all four casts, and [pointers in C++](/posts/pointers-in-cpp/) for what an address really is.

---

## Take Your C++ Further

<!-- book-cta topic="pointers" placement="end_cta" -->

---

## Related Articles

- [C++ static_cast](/posts/cpp-static-cast/) — the cast for everyday conversions.
- [C++ Type Casting Explained](/posts/cpp-type-casting/) — all four C++ casts compared.
- [Pointers in C++](/posts/pointers-in-cpp/) — addresses and what they point at.
- [Comparing Floating-Point Numbers in C++](/posts/cpp-float-comparison/) — how floats are stored and why it matters.
- [C++ Memory Management](/posts/memory-management-cpp/) — the stack, the heap and object lifetimes.
