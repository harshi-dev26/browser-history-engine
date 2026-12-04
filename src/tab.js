class Tab {
  constructor(id) {
    this.id = id;
    this.backStack = [];
    this.currentPage = null;
    this.forwardStack = [];
  }

  visit(page) {
    if (this.currentPage !== null) {
      this.backStack.push(this.currentPage);
    }
    this.currentPage = page;
    this.forwardStack = [];
  }

  back() {
    if (this.backStack.length === 0) {
      throw new Error("There is no page in the back history.");
    }
    this.forwardStack.push(this.currentPage);
    this.currentPage = this.backStack.pop();
  }

  forward() {
    if (this.forwardStack.length === 0) {
      throw new Error("There is no page in the forward history.");
    }
    this.backStack.push(this.currentPage);
    this.currentPage = this.forwardStack.pop();
  }

  toJSON() {
    return {
      id: this.id,
      backStack: [...this.backStack],
      currentPage: this.currentPage,
      forwardStack: [...this.forwardStack],
    };
  }
}

module.exports = { Tab };
