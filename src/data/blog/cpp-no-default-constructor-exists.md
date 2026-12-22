---
title: "How to Fix \"no default constructor exists for class\" in C++ (C2512)"
description: "Fix \"no default constructor exists for class\" and C2512 in C++: an object made without arguments, a class member, a base class, or an array of objects."
pubDatetime: 2026-12-22T00:00:00Z
author: "Sahil"
tags: ["C++", "beginner", "errors", "visual-studio", "OOP"]
draft: false
featured: false
hideMidOptin: true
faqSchema:
  - question: "What does \"no default constructor exists for class\" mean?"
    answer: "Your code creates an object without giving it any arguments, but the class has no constructor that can be called that way. Either pass the arguments its constructor needs, or add a constructor that takes none."
  - question: "Why did my default constructor disappear?"
    answer: "C++ only writes a default constructor for you when the class has no constructors at all. As soon as you write one that takes arguments, the automatic one is no longer created. Add Player() = default; to get it back."
  - question: "What is error C2512 in Visual Studio?"
    answer: "C2512 is the build error for the same problem: 'Player': no appropriate default constructor available. The red squiggle in the editor says no default constructor exists for class \"Player\"."
  - question: "What is the GCC version of this error?"
    answer: "GCC says no matching function for call to 'Player::Player()'. The empty brackets at the end mean it looked for a constructor with no arguments. Clang says no matching constructor for initialization of 'Player'."
---

# How to Fix "no default constructor exists for class" in C++ (C2512)

**Short answer:** an object is being created with **no arguments**, but its class only has constructors that need some. Pass the arguments, or add a constructor that takes none.

| Where | What you see |
|---|---|
| Visual Studio editor (red squiggle) | `no default constructor exists for class "Player"` |
| Visual Studio build | `C2512: 'Player': no appropriate default constructor available` |
| GCC (g++, MinGW, Code::Blocks) | `no matching function for call to 'Player::Player()'` |
| Clang (Xcode, macOS) | `no matching constructor for initialization of 'Player'` |

A *default constructor* is one you can call with no arguments. C++ writes one for you, but **only if the class has no constructors at all**. Write `Player(std::string n)` and the free one is gone.

<!-- optin-quick error="no default constructor exists for class" -->

---

## Cause 1: Creating an Object Without Its Arguments

```cpp
#include <iostream>
#include <string>

class Player {
    std::string name;
public:
    Player(std::string n) : name(n) {}
    std::string getName() const { return name; }
};

int main() {
    Player p;
    std::cout << p.getName() << '\n';
}
```

```
Visual Studio editor:  no default constructor exists for class "Player"
MSVC build:            error C2512: 'Player': no appropriate default constructor available
GCC:                   error: no matching function for call to 'Player::Player()'
Clang:                 error: no matching constructor for initialization of 'Player'
```

`Player` can only be made with a name, and `Player p;` doesn't give one.

**Fix 1:** pass the argument. If a player without a name makes no sense, this is the right fix:

```cpp
Player p("Sam");
std::cout << p.getName() << '\n';   // Sam
```

**Fix 2:** give the parameter a default value, so the constructor works with or without an argument:

```cpp
#include <iostream>
#include <string>

class Player {
    std::string name;
public:
    Player(std::string n = "Unknown") : name(n) {}
    std::string getName() const { return name; }
};

int main() {
    Player a;
    Player b("Sam");
    std::cout << a.getName() << ' ' << b.getName() << '\n';   // Unknown Sam
}
```

You can also bring back the automatic one with `Player() = default;`. If you do, give plain number members a starting value (`int health = 100;`), because the automatic constructor leaves them uninitialized.

## Cause 2: A Class Member That Needs Arguments

```cpp
#include <iostream>

class Engine {
    int power;
public:
    Engine(int p) : power(p) {}
    int getPower() const { return power; }
};

class Car {
    Engine engine;
public:
    Car(int p) {
        engine = Engine(p);
    }
    int getPower() const { return engine.getPower(); }
};

int main() {
    Car car(150);
    std::cout << car.getPower() << '\n';
}
```

```
Visual Studio editor:  no default constructor exists for class "Engine"
MSVC build:            error C2512: 'Engine': no appropriate default constructor available
GCC:                   error: no matching function for call to 'Engine::Engine()'
Clang:                 error: constructor for 'Car' must explicitly initialize the member 'engine'
                       which does not have a default constructor
```

This one catches people out, because the code does seem to set `engine`. But all members are created **before** the constructor's `{ }` body runs. By the time `engine = Engine(p);` is reached, C++ has already had to build an `Engine` with no arguments, and it can't.

**Fix:** use an initializer list, which passes the argument while the member is being created:

```cpp
#include <iostream>

class Engine {
    int power;
public:
    Engine(int p) : power(p) {}
    int getPower() const { return power; }
};

class Car {
    Engine engine;
public:
    Car(int p) : engine(p) {}
    int getPower() const { return engine.getPower(); }
};

int main() {
    Car car(150);
    std::cout << car.getPower() << '\n';   // 150
}
```

More in the [initializer list guide](/posts/cpp-initializer-list/).

<!-- book-cta topic="oop" placement="mid_article" -->

## Cause 3: A Base Class That Needs Arguments

```cpp
#include <iostream>

class Animal {
    int legs;
public:
    Animal(int n) : legs(n) {}
    int getLegs() const { return legs; }
};

class Dog : public Animal {
public:
    Dog() {}
};

int main() {
    Dog d;
    std::cout << d.getLegs() << '\n';
}
```

```
Visual Studio editor:  no default constructor exists for class "Animal"
MSVC build:            error C2512: 'Animal': no appropriate default constructor available
GCC:                   error: no matching function for call to 'Animal::Animal()'
Clang:                 error: constructor for 'Dog' must explicitly initialize the base class 'Animal'
                       which does not have a default constructor
```

`Dog` has a default constructor, so look at which class the message names: it's `Animal`. Every `Dog` contains an `Animal`, which has to be built first. **Fix:** call the base constructor in the initializer list, and the program prints `4`:

```cpp
class Dog : public Animal {
public:
    Dog() : Animal(4) {}
};
```

See [inheritance in C++](/posts/cpp-inheritance/) for the order things are built in.

## Cause 4: An Array of Objects

```cpp
#include <iostream>

class Point {
public:
    int x, y;
    Point(int a, int b) : x(a), y(b) {}
};

int main() {
    Point corners[2];
    std::cout << corners[0].x << '\n';
}
```

```
Visual Studio editor:  no default constructor exists for class "Point"
MSVC build:            error C2512: 'Point': no appropriate default constructor available
GCC:                   error: no matching function for call to 'Point::Point()'
Clang:                 error: no matching constructor for initialization of 'Point[2]'
```

An array creates all its objects straight away. **Fix:** give each one its values, or use a [vector](/posts/cpp-vector-tutorial/), which can start empty and create objects as you add them:

```cpp
#include <iostream>
#include <vector>

class Point {
public:
    int x, y;
    Point(int a, int b) : x(a), y(b) {}
};

int main() {
    Point corners[2] = {{0, 0}, {5, 7}};
    std::vector<Point> points;
    points.emplace_back(3, 4);
    std::cout << corners[1].x << ' ' << points[0].y << '\n';   // 5 4
}
```

## Quick Reference

| Situation | Fix |
|---|---|
| `Player p;` | `Player p("Sam");`, or add a default constructor |
| The class is a member of another class | Set it in the initializer list: `Car(int p) : engine(p) {}` |
| The message names a base class | `Dog() : Animal(4) {}` |
| `Point corners[2];` | List the values, or use a `std::vector` |

---

## Take Your C++ Further

<!-- book-cta topic="oop" placement="end_cta" -->

---

## Related Articles

- [C++ Error Messages Explained](/posts/cpp-error-messages/) — the most common errors and what they mean.
- [C++ Constructors and Destructors](/posts/cpp-constructors-destructors/) — default, parameterized and copy constructors.
- [C++ Initializer Lists](/posts/cpp-initializer-list/) — setting members as they are created.
- [How to Fix 'no matching function for call to'](/posts/cpp-no-matching-function-for-call/) — GCC's wording, and its other causes.
- [How to Fix 'member is inaccessible'](/posts/cpp-member-is-inaccessible/) — when the constructor exists but is private.
- [C++ Inheritance](/posts/cpp-inheritance/) — how base and derived classes fit together.
