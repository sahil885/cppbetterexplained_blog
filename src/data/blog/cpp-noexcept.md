---
title: "C++ noexcept: What It Means and Why It Makes Vectors Faster"
description: "noexcept in C++: what happens if a noexcept function throws, the noexcept operator, and why a noexcept move constructor lets std::vector move, not copy."
pubDatetime: 2026-12-07T00:00:00Z
author: "Sahil"
tags: ["C++", "exceptions", "move-semantics", "tutorial"]
draft: false
featured: false
faqSchema:
  - question: "What does noexcept mean in C++?"
    answer: "It's a promise that a function won't let an exception escape. If one does, the program doesn't look for a catch block: it calls std::terminate and stops. In return, the compiler and the standard library can choose faster code paths."
  - question: "What happens if a noexcept function throws?"
    answer: "std::terminate is called and the program ends, even if the caller has a try/catch around the call. With GCC the message is terminate called after throwing an instance of, followed by the exception's type and what() text."
  - question: "Why should a move constructor be noexcept?"
    answer: "When a std::vector grows, it only moves its elements to the new memory if their move constructor is noexcept. Otherwise it copies them, so that it can recover if a copy throws. Marking the move constructor noexcept can turn every reallocation's copies into cheap moves."
  - question: "Are destructors noexcept?"
    answer: "Yes, by default. A destructor is implicitly noexcept unless you say otherwise, so throwing from one ends the program."
---

# C++ noexcept: What It Means and Why It Makes Vectors Faster

**Short answer:** `noexcept` on a function is a promise that **no exception will leave it**. If one does anyway, the program calls `std::terminate` and stops, and no `catch` block gets a chance. Its main practical use: mark your **move constructor** `noexcept`, because `std::vector` only moves elements when it grows if that move can't throw. Otherwise it copies them.

```cpp
Item(Item&& other) noexcept;   // move constructor that promises not to throw
```

---

## Breaking the Promise Ends the Program

```cpp
#include <iostream>
#include <stdexcept>

void save() noexcept {
    throw std::runtime_error("disk full");
}

int main() {
    try {
        save();
    } catch (const std::exception& e) {
        std::cout << "Caught: " << e.what() << '\n';
    }
}
```

All three compilers warn while compiling:

```
GCC:    warning: 'throw' will always call 'terminate' [-Wterminate]
Clang:  warning: 'save' has a non-throwing exception specification but can still throw [-Wexceptions]
MSVC:   warning C4297: 'save': function assumed not to throw an exception but does
```

And running it never reaches the `catch`:

```
terminate called after throwing an instance of 'std::runtime_error'
  what():  disk full
```

The `try`/`catch` in `main` is ignored: once the exception reaches the edge of a `noexcept` function, the program stops. That's the same message as an exception nobody catches; see [terminate called after throwing](/posts/cpp-terminate-called-after-throwing/). So only promise `noexcept` when the function really can't fail, or catches everything itself.

## Checking a Function: the noexcept Operator

`noexcept(expression)` asks the compiler, without running anything, whether the expression is declared not to throw:

```cpp
#include <iostream>

void a() noexcept {}
void b() {}

int main() {
    std::cout << noexcept(a()) << ' ' << noexcept(b()) << '\n';
}
```

```
1 0
```

The standard library uses exactly this check to decide how to do things, which leads to the important part.

<!-- book-cta topic="memory" placement="mid_article" -->

## Why It Matters: Vectors Copy Instead of Move

When a `std::vector` runs out of room, it allocates a bigger block of memory and transfers every element across. Here's a type that reports whether it's copied or moved:

```cpp
#include <iostream>
#include <vector>

struct Item {
    Item() = default;
    Item(const Item&) { std::cout << "copy "; }
    Item(Item&&) { std::cout << "move "; }
};

int main() {
    std::vector<Item> items(2);
    items.emplace_back();
    std::cout << '\n';
}
```

```
copy copy
```

The vector held 2 items and was full, so adding a third made it reallocate. Even though `Item` has a move constructor, the two existing items were **copied**. The reason: if a move threw halfway through, the vector could be left with some items moved out and no way back. Copies leave the originals untouched, so the vector uses them unless moving is guaranteed safe.

Add `noexcept` to the move constructor:

```cpp
#include <iostream>
#include <vector>

struct Item {
    Item() = default;
    Item(const Item&) { std::cout << "copy "; }
    Item(Item&&) noexcept { std::cout << "move "; }
};

int main() {
    std::vector<Item> items(2);
    items.emplace_back();
    std::cout << '\n';
}
```

```
move move
```

Same program, one word different, and every reallocation now moves instead of copying. For a type holding a big buffer or a long string, that's the difference between copying all the data and moving a pointer. All three compilers' standard libraries behave the same way.

If you don't write the move constructor yourself, the compiler-generated one is `noexcept` automatically whenever every member's move is. The problem only appears when you write your own and forget the word. See [move semantics](/posts/cpp-move-semantics/) and [vector reserve vs resize](/posts/cpp-vector-reserve-vs-resize/) for more on what happens when a vector grows.

## Where to Use noexcept

- **Move constructors and move assignment operators** you write yourself, as long as they only move pointers and plain values. This is the one that pays off.
- **`swap` functions**, for the same reason.
- **Small functions that can't fail**, such as getters that return a member. It documents the promise, though the speed gain is usually tiny.

Where not to use it: anything that allocates memory, opens files, or calls code that might throw. Adding `noexcept` there doesn't stop the exception; it turns it into a crash.

Destructors are already `noexcept` without you writing it, which is why an exception thrown out of a destructor ends the program too.

## Quick Reference

| Code | Meaning |
|---|---|
| `void f() noexcept;` | Promises no exception leaves `f`; breaking it calls `std::terminate` |
| `noexcept(f())` | `true` if `f()` is declared not to throw (checked at compile time) |
| `Item(Item&&) noexcept` | Lets `std::vector` move instead of copy when it grows |
| A destructor | `noexcept` by default |

For the basics of `try`, `catch` and `throw`, see [exception handling in C++](/posts/exception-handling-cpp/).

---

## Take Your C++ Further

<!-- book-cta topic="memory" placement="end_cta" -->

---

## Related Articles

- [Exception Handling in C++](/posts/exception-handling-cpp/) — try, catch and throw from the start.
- [C++ Move Semantics](/posts/cpp-move-semantics/) — what moving an object really does.
- [How to Fix 'terminate called after throwing an instance of'](/posts/cpp-terminate-called-after-throwing/) — the message a broken noexcept gives.
- [Vector reserve vs resize](/posts/cpp-vector-reserve-vs-resize/) — controlling when a vector reallocates.
- [The Rule of Three](/posts/cpp-rule-of-three/) — writing your own copy and move functions.
