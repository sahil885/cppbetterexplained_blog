---
title: "How to Fix \"member is inaccessible\" in C++ (Visual Studio C2248)"
description: "Fix \"member is inaccessible\" and C2248 in C++: a private member, a private constructor, private inheritance, a protected member, or a missing friend."
pubDatetime: 2026-12-14T00:00:00Z
author: "Sahil"
tags: ["C++", "beginner", "errors", "visual-studio", "OOP"]
draft: false
featured: false
hideMidOptin: true
faqSchema:
  - question: "What does \"member is inaccessible\" mean in C++?"
    answer: "You used a member of a class from somewhere that isn't allowed to see it. Members of a class are private unless you put them under public:, so code outside the class, including main, can't read or change them directly."
  - question: "What is error C2248 in Visual Studio?"
    answer: "C2248 is the build error for the same problem: cannot access private member declared in class, or cannot access protected member. The fix is the same: make the member public, add a public member function that uses it, or make the outside code a friend."
  - question: "Why is a public function inaccessible in a derived class?"
    answer: "If you write class Dog : Animal without the word public, a class inherits privately by default, which turns everything inherited from Animal private inside Dog. Write class Dog : public Animal."
  - question: "What is the GCC version of this error?"
    answer: "GCC says 'double Account::balance' is private within this context, or is protected within this context. Clang says 'balance' is a private member of 'Account'."
---

# How to Fix "member is inaccessible" in C++ (Visual Studio C2248)

**Short answer:** you used a class member from code that isn't allowed to see it. In a `class`, everything is **private** until you write `public:`, so `main` can't touch it.

| Where | What you see |
|---|---|
| Visual Studio editor (red squiggle) | `member "Account::balance" (declared at line 4) is inaccessible` |
| Visual Studio build | `C2248: 'Account::balance': cannot access private member declared in class 'Account'` |
| GCC (g++, MinGW, Code::Blocks) | `'double Account::balance' is private within this context` |
| Clang (Xcode, macOS) | `'balance' is a private member of 'Account'` |

<!-- optin-quick error="member is inaccessible" -->

---

## Cause 1: A Private Member Used Outside the Class

```cpp
#include <iostream>

class Account {
    double balance = 0;
};

int main() {
    Account acc;
    acc.balance = 100;
    std::cout << acc.balance << '\n';
}
```

```
Visual Studio editor:  member "Account::balance" (declared at line 4) is inaccessible
MSVC build:            error C2248: 'Account::balance': cannot access private member declared in class 'Account'
GCC:                   error: 'double Account::balance' is private within this context
Clang:                 error: 'balance' is a private member of 'Account'
```

There's no `public:` in `Account`, so `balance` is private. That's on purpose: private data can only be changed through the class's own functions, which can check the change first.

**Fix:** keep the data private and add public member functions:

```cpp
#include <iostream>

class Account {
    double balance = 0;
public:
    void deposit(double amount) { balance += amount; }
    double getBalance() const { return balance; }
};

int main() {
    Account acc;
    acc.deposit(100);
    std::cout << acc.getBalance() << '\n';   // 100
}
```

If the type is just a bundle of data with no rules, a `struct` is simpler. Its members are public by default. See [struct vs class](/posts/cpp-struct-vs-class/) and [getters and setters](/posts/cpp-getters-setters/).

## Cause 2: A Constructor Above public:

```cpp
#include <iostream>

class Player {
    Player(int hp) : health(hp) {}
    int health;
public:
    int getHealth() const { return health; }
};

int main() {
    Player p(100);
    std::cout << p.getHealth() << '\n';
}
```

```
Visual Studio editor:  "Player::Player(int)" (declared at line 4) is inaccessible
MSVC build:            error C2248: 'Player::Player': cannot access private member declared in class 'Player'
GCC:                   error: 'Player::Player(int)' is private within this context
Clang:                 error: calling a private constructor of class 'Player'
```

Constructors follow the same rule as everything else. This one sits before `public:`, so it's private and `main` can't create a `Player`. **Fix:** move the constructor under `public:`. The program then prints `100`. More in [constructors and destructors](/posts/cpp-constructors-destructors/).

<!-- book-cta topic="oop" placement="mid_article" -->

## Cause 3: Inheriting Without public

```cpp
#include <iostream>

class Animal {
public:
    void speak() const { std::cout << "Some sound\n"; }
};

class Dog : Animal {
};

int main() {
    Dog d;
    d.speak();
}
```

```
Visual Studio editor:  function "Animal::speak" (declared at line 5) is inaccessible
MSVC build:            error C2247: 'Animal::speak' not accessible because 'Dog' uses 'private' to inherit from 'Animal'
GCC:                   error: 'void Animal::speak() const' is inaccessible within this context
Clang:                 error: 'speak' is a private member of 'Animal'
```

`speak()` is public in `Animal`, so this one is confusing. The problem is `class Dog : Animal`. When a `class` inherits without saying how, it inherits **privately**, and everything from `Animal` becomes private inside `Dog`. Visual Studio's C2247 says exactly that.

**Fix:** `class Dog : public Animal`. Now `d.speak()` prints `Some sound`. The [inheritance guide](/posts/cpp-inheritance/) explains public, protected and private inheritance.

## Cause 4: A protected Member Used From main

```cpp
#include <iostream>

class Shape {
protected:
    double area = 0;
};

class Circle : public Shape {
public:
    void setRadius(double r) { area = 3.14159 * r * r; }
};

int main() {
    Circle c;
    c.setRadius(2);
    std::cout << c.area << '\n';
}
```

```
Visual Studio editor:  member "Shape::area" (declared at line 5) is inaccessible
MSVC build:            error C2248: 'Shape::area': cannot access protected member declared in class 'Shape'
GCC:                   error: 'double Shape::area' is protected within this context
Clang:                 error: 'area' is a protected member of 'Shape'
```

`protected` means "this class and the classes that inherit from it". `Circle` can use `area`, but `main` still can't. **Fix:** add a public getter to `Shape`, `double getArea() const { return area; }`, and print `c.getArea()`. It prints `12.5664`.

## Cause 5: An Outside Function That Needs Private Data

```cpp
#include <iostream>

class Point {
    int x = 1, y = 2;
};

std::ostream& operator<<(std::ostream& os, const Point& p) {
    return os << p.x << ", " << p.y;
}

int main() {
    Point p;
    std::cout << p << '\n';
}
```

```
Visual Studio editor:  member "Point::x" (declared at line 4) is inaccessible
MSVC build:            error C2248: 'Point::x': cannot access private member declared in class 'Point'
GCC:                   error: 'int Point::x' is private within this context
Clang:                 error: 'x' is a private member of 'Point'
```

`operator<<` has to be written outside the class, so it can't see `x` and `y`. **Fix:** declare it a `friend` inside the class. That gives it the same access as a member:

```cpp
class Point {
    int x = 1, y = 2;
    friend std::ostream& operator<<(std::ostream& os, const Point& p);
};
// std::cout << p prints: 1, 2
```

See [friend functions](/posts/cpp-friend-function/) and [operator overloading](/posts/cpp-operator-overloading/).

## Quick Reference

| Situation | Fix |
|---|---|
| `main` uses a private data member | Add public member functions (or use a `struct` for plain data) |
| The constructor is above `public:` | Move it under `public:` |
| `class Dog : Animal` | `class Dog : public Animal` |
| `main` uses a `protected` member | Add a public getter |
| `operator<<` needs private members | Make it a `friend` |

---

## Take Your C++ Further

<!-- book-cta topic="oop" placement="end_cta" -->

---

## Related Articles

- [C++ Error Messages Explained](/posts/cpp-error-messages/) — the most common errors and what they mean.
- [C++ Classes and Objects](/posts/cpp-classes-and-objects/) — public and private explained.
- [Getters and Setters in C++](/posts/cpp-getters-setters/) — the usual way to reach private data.
- [C++ Inheritance](/posts/cpp-inheritance/) — public, protected and private inheritance.
- [Friend Functions in C++](/posts/cpp-friend-function/) — giving one function access.
- [struct vs class in C++](/posts/cpp-struct-vs-class/) — the default access difference.
