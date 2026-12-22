---
title: "stoi vs atoi in C++: What's the Difference?"
description: "stoi vs atoi in C++: stoi throws an exception on bad input, atoi returns 0. See what each does with \"42abc\", \"hello\", an empty string and huge numbers."
pubDatetime: 2026-12-22T00:00:00Z
author: "Sahil"
tags: ["C++", "beginner", "strings", "tutorial"]
draft: false
featured: false
faqSchema:
  - question: "What is the difference between stoi and atoi in C++?"
    answer: "Both turn text into an int. std::stoi takes a std::string and throws an exception if the text isn't a number or is too big. atoi is an older C function that takes a C-style string and returns 0 for text that isn't a number, so you can't tell an error from a real zero."
  - question: "Should I use stoi or atoi?"
    answer: "Use std::stoi in C++ code. It works directly with std::string and tells you when something went wrong. atoi only makes sense when you already have a char* and are sure it holds a valid number."
  - question: "Does stoi check the whole string?"
    answer: "No. std::stoi(\"42abc\") returns 42 without an error, the same as atoi. Pass a second argument to find out how many characters were used, and compare it with the length of the string."
  - question: "Why can't I pass a std::string to atoi?"
    answer: "atoi needs a const char*, and a std::string doesn't convert to one automatically. Write atoi(s.c_str()), or use std::stoi(s)."
---

# stoi vs atoi in C++: What's the Difference?

**Short answer:** use `std::stoi`. Both turn text into an `int`, but when the text isn't a number, `stoi` throws an exception and `atoi` quietly returns `0`.

| | `std::stoi` | `atoi` |
|---|---|---|
| Header | `<string>` | `<cstdlib>` |
| Takes | `std::string` (or a C-style string) | C-style string only (`const char*`) |
| Text that isn't a number | Throws `std::invalid_argument` | Returns `0` |
| Number too big for an `int` | Throws `std::out_of_range` | Undefined behavior |
| Can report where the number ended | Yes | No |
| Other number bases (hex, binary) | Yes | No |
| Available since | C++11 | C |

---

## The Same Input, Side by Side

```cpp
#include <cstdlib>
#include <iostream>
#include <stdexcept>
#include <string>

int main() {
    for (std::string s : {"42", "  42", "42abc", "3.99", "hello", ""}) {
        std::cout << '"' << s << "\": atoi " << atoi(s.c_str()) << ", stoi ";
        try {
            std::cout << std::stoi(s) << '\n';
        } catch (const std::invalid_argument&) {
            std::cout << "throws invalid_argument\n";
        }
    }
}
```

```
"42": atoi 42, stoi 42
"  42": atoi 42, stoi 42
"42abc": atoi 42, stoi 42
"3.99": atoi 3, stoi 3
"hello": atoi 0, stoi throws invalid_argument
"": atoi 0, stoi throws invalid_argument
```

On good input they agree. Both skip spaces at the start, and both stop at the first character that doesn't belong. That's why `"42abc"` gives `42` and `"3.99"` gives `3`, with no error from either.

The difference is the last two lines. `atoi("hello")` returns `0`, and so does `atoi("0")`. If a user types their age as `hello`, your program carries on with an age of 0.

## Numbers That Are Too Big

A normal `int` stops at [2147483647](/posts/cpp-int-max-min/). `stoi` checks for that:

```cpp
#include <iostream>
#include <stdexcept>
#include <string>

int main() {
    try {
        int n = std::stoi("99999999999");
        std::cout << n << '\n';
    } catch (const std::out_of_range&) {
        std::cout << "Too big for an int\n";
    }
}
```

```
Too big for an int
```

With `atoi`, the result is **undefined behavior**: the C++ standard doesn't say what happens. When I ran `atoi("99999999999")` with GCC, it returned `1215752191`, a wrong number with no warning. If you need bigger values, use `std::stoll`, which returns a `long long`.

<!-- book-cta topic="fundamentals" placement="mid_article" -->

## Passing a std::string to atoi

```cpp
std::string s = "42";
int n = atoi(s);   // error
```

```
Visual Studio editor:  no suitable conversion function from "std::string" to "const char *" exists
MSVC build:            error C2664: 'int atoi(const char *)': cannot convert argument 1
                       from 'std::string' to 'const char *'
GCC:                   error: cannot convert 'std::string' to 'const char*'
Clang:                 error: no matching function for call to 'atoi'
```

`atoi` comes from C, which has no `std::string`. Either write `atoi(s.c_str())`, or use `std::stoi(s)` and skip the problem.

## Rejecting Input Like "42abc"

Neither function complains about extra characters, but `stoi` can tell you how many it used. Give it a second argument and compare that with the length:

```cpp
#include <iostream>
#include <stdexcept>
#include <string>

bool toInt(const std::string& text, int& result) {
    try {
        std::size_t used = 0;
        int value = std::stoi(text, &used);
        if (used != text.size()) {
            return false;   // something was left over
        }
        result = value;
        return true;
    } catch (const std::exception&) {
        return false;       // not a number, or too big
    }
}

int main() {
    for (std::string s : {"42", "42abc", "hello", "99999999999"}) {
        int n = 0;
        if (toInt(s, n)) {
            std::cout << s << " -> " << n << '\n';
        } else {
            std::cout << s << " -> not a valid int\n";
        }
    }
}
```

```
42 -> 42
42abc -> not a valid int
hello -> not a valid int
99999999999 -> not a valid int
```

This is the version to use for anything a person typed. For more ways to check text first, see [how to check if a string is a number](/posts/cpp-string-is-number/).

## Hex and Binary With stoi

`stoi` takes a third argument, the number base. `atoi` only reads base 10:

```cpp
#include <iostream>
#include <string>

int main() {
    std::cout << std::stoi("ff", nullptr, 16) << '\n';
    std::cout << std::stoi("1010", nullptr, 2) << '\n';
}
```

```
255
10
```

## When atoi Is Fine

You'll still meet `atoi` in older code and in C. It's reasonable when you already have a `char*` you know is a valid number, or when exceptions are turned off, as in some embedded projects. There, `std::from_chars` (C++17, in `<charconv>`) is the better modern choice: it doesn't throw, and it does report errors.

---

## Take Your C++ Further

<!-- book-cta topic="fundamentals" placement="end_cta" -->

---

## Related Articles

- [How to Convert a String to int in C++](/posts/cpp-string-to-int/) — every method, with examples.
- [Check if a String Is a Number in C++](/posts/cpp-string-is-number/) — testing text before you convert it.
- [C++ int to string](/posts/cpp-int-to-string/) — going the other way.
- [Input Validation in C++](/posts/cpp-input-validation/) — handling bad input from cin.
- [terminate called after throwing an instance of](/posts/cpp-terminate-called-after-throwing/) — what an uncaught stoi exception looks like.
