---
title: "How to Fix \"incomplete type is not allowed\" in C++"
description: "Fix \"incomplete type is not allowed\" in C++: a missing #include like <sstream>, a forward-declared class, a class inside itself, void, and int a[]."
pubDatetime: 2026-12-22T00:00:00Z
author: "Sahil"
tags: ["C++", "beginner", "errors", "visual-studio"]
draft: false
featured: false
hideMidOptin: true
faqSchema:
  - question: "What does \"incomplete type is not allowed\" mean in C++?"
    answer: "C++ knows a type's name but hasn't seen its full definition, so it doesn't know how big it is or what is inside it. The usual causes are a missing #include, a class that has only been forward declared, a class that contains itself, a variable of type void, or an array with no size."
  - question: "Why is std::stringstream an incomplete type?"
    answer: "The header <sstream> is missing. <iostream> can bring in the name std::stringstream without its definition, so the name is recognized but can't be used. Add #include <sstream>."
  - question: "Can I use a forward-declared class at all?"
    answer: "Yes, as a pointer or a reference: class Player; is enough for Player* p; or void show(const Player& p);. You need the full definition to create an object, use its members or inherit from it."
  - question: "What is the GCC version of this error?"
    answer: "GCC says has incomplete type and cannot be defined, or invalid use of incomplete type. Clang says variable has incomplete type. Visual Studio's build output says C2079: uses undefined class, or C2027: use of undefined type."
---

# How to Fix "incomplete type is not allowed" in C++

**Short answer:** C++ has seen the type's **name** but not its **definition**. Most often a header is missing: `std::stringstream` needs `#include <sstream>`. If it's your own class, include the header that contains the full class, not just `class Player;`.

Newer versions of Visual Studio name the type in the message, as in `incomplete type "Player" is not allowed`. The build error depends on the cause:

| Cause | MSVC build | GCC |
|---|---|---|
| Missing header or definition | `C2079: 'ss' uses undefined class` | `has incomplete type and cannot be defined` |
| Using a member of an undefined class | `C2027: use of undefined type` | `invalid use of incomplete type` |
| A class inside itself | `C2460: uses 'Node', which is being defined` | `field 'next' has incomplete type` |
| A `void` variable | `C2182: this use of 'void' is not valid` | `variable or field 'result' declared void` |
| An array with no size | `C2133: 'scores': unknown size` | `storage size of 'scores' isn't known` |

<!-- optin-quick error="incomplete type is not allowed" -->

---

## Cause 1: A Missing #include

```cpp
#include <iostream>
#include <string>

int main() {
    std::stringstream ss;
}
```

```
Visual Studio editor:  incomplete type "std::stringstream" is not allowed
MSVC build:            error C2079: 'ss' uses undefined class 'std::basic_stringstream<char,...>'
GCC:                   error: aggregate 'std::stringstream ss' has incomplete type and cannot be defined
Clang:                 error: implicit instantiation of undefined template 'std::basic_stringstream<char>'
```

`<iostream>` mentions the name `std::stringstream` without defining it, which is why you get this message and not "undefined". **Fix:** add the header that defines it:

```cpp
#include <iostream>
#include <sstream>
#include <string>

int main() {
    std::stringstream ss("10 20");
    int a, b;
    ss >> a >> b;
    std::cout << a + b << '\n';   // 30
}
```

The same goes for `std::ifstream` and `std::ofstream`, which need `<fstream>`. See the [stringstream guide](/posts/cpp-stringstream/).

## Cause 2: A Class That's Only Been Forward Declared

```cpp
#include <iostream>

class Player;

int main() {
    Player p;
    std::cout << "ok\n";
}
```

```
Visual Studio editor:  incomplete type "Player" is not allowed
MSVC build:            error C2079: 'p' uses undefined class 'Player'
GCC:                   error: aggregate 'Player p' has incomplete type and cannot be defined
Clang:                 error: variable has incomplete type 'Player'
```

`class Player;` is a *forward declaration*. It promises that the class exists somewhere, and nothing more. Creating a `Player` needs its size, so C++ has to see the whole class first.

You get the same error for reaching inside one, even through a reference or pointer:

```cpp
class Player;

void show(const Player& p) {
    std::cout << p.score << '\n';   // error: what is score?
}
```

**Fix:** put the full class above the code that uses it, or `#include "Player.h"` in that file. This table shows what a forward declaration is enough for:

| With only `class Player;` | Allowed? |
|---|---|
| `Player* p;` or `Player& p` as a parameter | Yes |
| `Player p;` | No |
| `p.score` or `p->score` | No |
| `class Boss : public Player` | No |

A good habit is to forward declare in headers when a pointer or reference is all you need, and include the full header in the `.cpp` file. More in [C++ header files](/posts/cpp-header-files/).

<!-- book-cta topic="pointers" placement="mid_article" -->

## Cause 3: A Class That Contains Itself

```cpp
struct Node {
    int value;
    Node next;
};

int main() {
    Node n;
}
```

```
Visual Studio editor:  incomplete type "Node" is not allowed
MSVC build:            error C2460: 'Node::next': uses 'Node', which is being defined
GCC:                   error: field 'next' has incomplete type 'Node'
Clang:                 error: field has incomplete type 'Node'
```

A `Node` holding a whole `Node`, which holds another `Node`, would never end. **Fix:** store a pointer. It has a fixed size, whatever it points to:

```cpp
#include <iostream>

struct Node {
    int value;
    Node* next;
};

int main() {
    Node second{20, nullptr};
    Node first{10, &second};
    std::cout << first.next->value << '\n';   // 20
}
```

That is exactly how a [linked list](/posts/cpp-linked-list/) is built.

## Cause 4: Storing the Result of a void Function

```cpp
#include <iostream>

void greet() {
    std::cout << "Hi\n";
}

int main() {
    void result = greet();
}
```

```
Visual Studio editor:  incomplete type "void" is not allowed
MSVC build:            error C2182: 'result': this use of 'void' is not valid
GCC:                   error: variable or field 'result' declared void
Clang:                 error: variable has incomplete type 'void'
```

`void` means "returns nothing", so there's nothing to store. **Fix:** just call it, `greet();`. If you do need a value back, change the function to return one, such as an `int`. See the [functions tutorial](/posts/cpp-functions-tutorial/).

## Cause 5: An Array With No Size

```cpp
#include <iostream>

int main() {
    int scores[];
    scores[0] = 90;
    std::cout << scores[0] << '\n';
}
```

```
Visual Studio editor:  incomplete type "int []" is not allowed
MSVC build:            error C2133: 'scores': unknown size
GCC:                   error: storage size of 'scores' isn't known
Clang:                 error: definition of variable with array type needs an explicit size or an initializer
```

Empty brackets only work when a list of values follows, because C++ counts them for you. **Fix:** `int scores[3];`, or `int scores[] = {90, 85, 70};`. If you don't know the size in advance, use a [vector](/posts/cpp-vector-tutorial/).

## Quick Reference

| You see it on | Fix |
|---|---|
| `std::stringstream ss;` | `#include <sstream>` |
| `std::ifstream file;` | `#include <fstream>` |
| `Player p;` after `class Player;` | Include the header with the full class |
| `Node next;` inside `Node` | `Node* next;` |
| `void result = greet();` | `greet();` |
| `int scores[];` | `int scores[3];` or a `std::vector<int>` |

---

## Take Your C++ Further

<!-- book-cta topic="pointers" placement="end_cta" -->

---

## Related Articles

- [C++ Error Messages Explained](/posts/cpp-error-messages/) — the most common errors and what they mean.
- [C++ Header Files Explained](/posts/cpp-header-files/) — declarations, definitions and what goes where.
- [How to Fix 'not a class or struct name'](/posts/cpp-not-a-class-or-struct-name/) — when a base class can't be found.
- [How to Fix 'identifier is undefined'](/posts/cpp-identifier-is-undefined/) — when C++ doesn't know the name at all.
- [C++ Linked List](/posts/cpp-linked-list/) — why nodes store pointers.
- [C++ stringstream](/posts/cpp-stringstream/) — reading and building strings.
