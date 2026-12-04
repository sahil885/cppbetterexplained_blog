---
title: "How to Find an Element in a Vector in C++ (std::find)"
description: "Learn how to find an element in a vector in C++ with std::find: check if a value exists, get its index, and use find_if with a lambda for custom conditions."
modDatetime: 2026-12-04T00:00:00Z
pubDatetime: 2026-06-18T00:00:00Z
author: "Sahil"
tags: ["C++", "beginner", "vectors", "tutorial"]
faqSchema:
  - question: "Does std::vector have a find() method?"
    answer: "No. std::vector has no find member, so v.find(x) doesn't compile. Use the std::find algorithm from <algorithm> instead: std::find(v.begin(), v.end(), x). Containers like std::set, std::map and std::string do have their own find."
  - question: "How do you find an element in a vector in C++?"
    answer: "Use std::find from the <algorithm> header: auto it = std::find(v.begin(), v.end(), value). If it equals v.end(), the value was not found; otherwise it points to the match."
  - question: "How do you get the index of an element in a vector?"
    answer: "After std::find returns an iterator, use std::distance(v.begin(), it) to convert it into a position. This gives the zero-based index of the first matching element."
  - question: "How do you find an element that matches a condition?"
    answer: "Use std::find_if with a lambda, such as std::find_if(v.begin(), v.end(), [](int x){ return x > 10; }). It returns the first element for which the lambda is true."
draft: false
featured: false
---

# How to Find an Element in a Vector

**Short answer:** `std::find(v.begin(), v.end(), value)` from `<algorithm>` returns an iterator to the first match, or `v.end()` if the value isn't there. A vector has no `.find()` of its own.

Searching a vector is something you'll do constantly — checking if a value is present, finding where it sits, or locating the first item that matches a rule. C++ gives you `std::find` and `std::find_if` for exactly this. Here's how to use them.

---

## The Basics: std::find

`std::find` lives in the `<algorithm>` header. You give it the start and end of the vector plus the value you want, and it hands back an iterator:

```cpp
#include <iostream>
#include <vector>
#include <algorithm>

int main() {
    std::vector<int> nums = {3, 9, 14, 27, 5};

    auto it = std::find(nums.begin(), nums.end(), 14);
    if (it != nums.end())
        std::cout << "Found it!\n";
    else
        std::cout << "Not here.\n";
    return 0;
}
```

The key is the test `it != nums.end()`. The special "end" iterator means "past the last element," so getting it back means the value wasn't found. Always check against `end()` before using the result.

---

## How to Get the Index of an Element in a Vector

An iterator tells you *where* the match is, but often you want a plain number. Convert it with `std::distance`:

```cpp
#include <iostream>
#include <vector>
#include <algorithm>

int main() {
    std::vector<int> nums = {3, 9, 14, 27, 5};
    auto it = std::find(nums.begin(), nums.end(), 27);
    if (it != nums.end()) {
        int index = std::distance(nums.begin(), it);
        std::cout << "27 is at index " << index << "\n";  // 3
    }
    return 0;
}
```

`std::distance` measures how far the match is from the beginning, which is exactly the zero-based index. Note the check is still there — never call `distance` on an iterator you haven't confirmed.

<!-- book-cta topic="containers" placement="mid_article" -->

---

## Searching by a Condition: find_if

Sometimes you don't have an exact value — you want "the first number over 10" or "the first empty name." That's what `std::find_if` is for. You pass it a small function (a lambda) that returns `true` for a match:

```cpp
#include <iostream>
#include <vector>
#include <algorithm>

int main() {
    std::vector<int> nums = {3, 9, 14, 27, 5};
    auto it = std::find_if(nums.begin(), nums.end(),
                           [](int x){ return x > 10; });
    if (it != nums.end())
        std::cout << "First number over 10: " << *it << "\n";  // 14
    return 0;
}
```

The lambda `[](int x){ return x > 10; }` is called on each element until one returns `true`. `find_if` then stops and returns that element. This is far cleaner than writing your own loop with a flag.

**std::find vs find_if — which should you use?** Use `std::find` when you're looking for an exact value (`find(v.begin(), v.end(), 42)`). Use `std::find_if` when you're looking for the first element matching a *condition* (`x > 10`, `name.starts_with("A")`). They return the same thing: an iterator to the match, or `end()` if nothing matched.

---

## How to Check if a Vector Contains a Value

If you only care *whether* something is present — not where — compare `find` to `end()` right in a `bool`:

```cpp
#include <iostream>
#include <vector>
#include <algorithm>
#include <string>

int main() {
    std::vector<std::string> names = {"Ann", "Bob", "Cy"};
    bool hasBob = std::find(names.begin(), names.end(), "Bob") != names.end();
    std::cout << (hasBob ? "Bob is here\n" : "No Bob\n");
    return 0;
}
```

This reads almost like a sentence: "does names contain Bob?" It works for strings, ints, and any type that supports `==`.

---

## Why Doesn't vector.find() Work?

Many containers have a `find` member, so it's natural to try one on a vector:

```cpp
#include <iostream>
#include <vector>

int main() {
    std::vector<int> scores = {90, 85, 77};
    auto it = scores.find(85);
}
```

```
GCC:    error: 'class std::vector<int>' has no member named 'find'
Clang:  error: no member named 'find' in 'std::vector<int>'
MSVC:   error C2039: 'find': is not a member of 'std::vector<int,std::allocator<int>>'
```

`std::vector` deliberately has no `find`. Searching works the same way for every sequence, so it lives in `<algorithm>` as `std::find`, and you pass it the range to search. `std::string`, `std::set` and `std::map` do have a `find` member; for strings, see [string find()](/posts/cpp-string-find/).

## Find Every Match, and Count Them

`std::find` stops at the first match. To find every position, loop over the indexes; to know only how many there are, use `std::count`:

```cpp
#include <algorithm>
#include <iostream>
#include <vector>

int main() {
    std::vector<int> scores = {90, 85, 77, 85, 60};

    for (std::size_t i = 0; i < scores.size(); i++) {
        if (scores[i] == 85) {
            std::cout << "85 at index " << i << '\n';
        }
    }
    std::cout << "Count: " << std::count(scores.begin(), scores.end(), 85) << '\n';
}
```

```
85 at index 1
85 at index 3
Count: 2
```

---

## A Note on Speed

`std::find` checks elements one by one, so on a vector of `n` items it may look at all `n` — fine for small or unsorted data. If you search a large collection constantly, a `std::set` or `std::unordered_map` can look values up far faster. For everyday vector searches, though, `std::find` is the right, simple choice.

---

## Related Articles

- [Best C++ Books and Resources for Beginners in 2026](/posts/best-cpp-books-resources/) — if you'd rather learn from one structured source than a hundred scattered tutorials, start here.
- [C++ Vector Tutorial](/posts/cpp-vector-tutorial/) — the complete guide to std::vector
- [How to Print a Vector in C++](/posts/cpp-print-vector/) — show what you searched
- [C++ Remove from Vector](/posts/cpp-remove-from-vector/) — erase the element you found
- [C++ Lambda Functions](/posts/cpp-lambda-functions/) — the little functions find_if uses
- [C++ std::sort Explained](/posts/cpp-sort-algorithm/) — sorting enables even faster search

---

## Take Your C++ Further

<!-- book-cta topic="containers" placement="end_cta" -->
