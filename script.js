window.onload = function () {
  loadToDos();
  setupTaskCheckboxes();

  // Initialize mobile bar with all tasks
  rebuildMobileBarFromAllTasks();

  // Hide clear button initially
  clearSearchBtn.style.display = "none";
};

// ------------------ ELEMENTS ------------------
let ulEditBox = document.getElementById("ulEditBox");
let ulBoxGen = document.getElementById("ulboxgen");
let closeBtnFromUlBox = document.getElementById("closebtnfromulbox");
let ulBoxDefault = document.getElementById("ulboxdefault");

let topIcon = document.getElementById("topicon");
let iconRadios = document.querySelectorAll('input[name="icon"]');
let colorRadios = document.querySelectorAll('input[name="color"]');

let ulBoxCreator = document.getElementById("createbtnforulbox");
let ulHolder = document.getElementById("ulholder");
let boxName = document.getElementById("boxname");

let deleteWarningDiv = document.getElementById("deletewarningdiv");
let deleteBtn = document.getElementById("deletebtn");
let cancelBtn = document.getElementById("cancelbtn");

let listCreatorHolder = document.getElementById("listcreatorholder");
let listCreatorCreateBtn = document.getElementById("listcreatorcreatebtn");
let listCreatorCloseBtn = document.getElementById("listcreatorclosebtn");
let listCreatorText = document.getElementById("listcreatortext");

let mobileBarHolder = document.getElementById("mobilebarholder");

// Search elements
let searchInput = document.getElementById("searchInput");
let clearSearchBtn = document.getElementById("clearSearchBtn");

// ------------------ VARIABLES ------------------
let selectedEmoji = "";
let selectedColor = "";
let boxToDelete = null;
let currentLiHolder = null;
let currentListEmoji = "📝";
let currentBoxIndex = 0;
let isLongPressActive = false;
let isEditMode = false; // Track if we're in edit mode (trashbin icons showing)

// ------------------ HELPER FUNCTIONS ------------------

// Helper function to find main task by box and task indices
function findMainTaskByIndices(boxIndex, taskIndex) {
  const todoListPages = document.querySelectorAll(".ulboxgendiv");
  if (todoListPages[boxIndex]) {
    const tasks = todoListPages[boxIndex].querySelectorAll(".lifromulbox");
    if (tasks[taskIndex]) {
      return tasks[taskIndex];
    }
  }
  return null;
}

// Helper function to find mobile bar item by indices
function findMobileBarItem(boxIndex, taskIndex) {
  const mobileBarItems = mobileBarHolder.querySelectorAll(".mobilebaritem");
  for (let item of mobileBarItems) {
    if (
      parseInt(item.dataset.boxIndex) === boxIndex &&
      parseInt(item.dataset.taskIndex) === taskIndex
    ) {
      return item;
    }
  }
  return null;
}

// Update task description based on checked state
function updateTaskDescription(taskElement, isChecked) {
  const pTag = taskElement.querySelector(".userinputname p");
  if (pTag) {
    pTag.textContent = isChecked ? "Completed" : "Not Complete";
  }
}

// ------------------ MOBILE BAR FUNCTIONS ------------------

// Function to create mobile bar item
function createMobileBarItem(
  taskText,
  emoji,
  todoListPage,
  boxIndex,
  taskIndex,
  isChecked = false
) {
  let newMobileBarItem = document.createElement("div");
  newMobileBarItem.className = "lifromulbox mobilebaritem";
  newMobileBarItem.dataset.boxIndex = boxIndex;
  newMobileBarItem.dataset.taskIndex = taskIndex; // Add task index

  newMobileBarItem.innerHTML = `
    <div class="iconforli">${emoji || "📝"}</div>
    <div class="userinputname">
      <h1>${taskText}</h1>
      <p>${isChecked ? "Completed" : "Not Complete"}</p>
    </div>
    <label>
      <input type="checkbox" class="userinputcb" ${isChecked ? "checked" : ""}>
      <div></div>
    </label>
  `;

  // Add click event to navigate to the todo list page
  newMobileBarItem.addEventListener("click", (e) => {
    // Don't trigger if clicking on checkbox
    if (!e.target.closest("label")) {
      todoListPage.style.display = "flex";
    }
  });

  // Add checkbox change event to sync with main list
  const checkbox = newMobileBarItem.querySelector(".userinputcb");
  checkbox.addEventListener("change", function () {
    // Find the corresponding task in the main list
    const mainTask = findMainTaskByIndices(boxIndex, taskIndex);
    if (mainTask) {
      const mainCheckbox = mainTask.querySelector(".userinputcb");
      mainCheckbox.checked = this.checked;

      // Update description in both main task and mobile bar
      updateTaskDescription(mainTask, this.checked);
      updateTaskDescription(newMobileBarItem, this.checked);

      // Update checked class
      if (this.checked) {
        mainTask.classList.add("lichecked");
      } else {
        mainTask.classList.remove("lichecked");
      }

      saveToDos(); // Save state to localStorage
    }
  });

  // Add to mobile bar holder
  mobileBarHolder.appendChild(newMobileBarItem);
  return newMobileBarItem;
}

// Function to update mobile bar when a box is deleted
function updateMobileBarAfterDelete(deletedBoxIndex) {
  // Remove mobile bar items for the deleted box
  const mobileBarItems = mobileBarHolder.querySelectorAll(".mobilebaritem");
  mobileBarItems.forEach((item) => {
    if (parseInt(item.dataset.boxIndex) === deletedBoxIndex) {
      item.remove();
    } else if (parseInt(item.dataset.boxIndex) > deletedBoxIndex) {
      // Update indices for items after the deleted one
      item.dataset.boxIndex = parseInt(item.dataset.boxIndex) - 1;
    }
  });
}

// Function to clear mobile bar
function clearMobileBar() {
  if (mobileBarHolder) {
    mobileBarHolder.innerHTML = "";
  }
}

// Function to rebuild mobile bar with all tasks
function rebuildMobileBarFromAllTasks() {
  clearMobileBar();

  // Add title for all tasks
  const allTasksTitle = document.createElement("div");
  allTasksTitle.className = "mobilenavtitle";
  allTasksTitle.innerHTML = `<h1>All Tasks</h1>`;
  mobileBarHolder.appendChild(allTasksTitle);

  let taskCount = 0;

  // Add tasks from regular boxes
  document
    .querySelectorAll('.ulboxgendiv:not([data-today="true"])')
    .forEach((todoListPage, boxIndex) => {
      const tasks = todoListPage.querySelectorAll(".lifromulbox");

      tasks.forEach((task, taskIndex) => {
        let taskText = task.querySelector(".userinputname h1").textContent;
        let emoji = task.querySelector(".iconforli").textContent;
        let isChecked = task.querySelector(".userinputcb").checked;

        // Create mobile bar item with current checkbox state
        createMobileBarItem(
          taskText,
          emoji,
          todoListPage,
          boxIndex,
          taskIndex,
          isChecked
        );
        taskCount++;
      });
    });

  // Add tasks from Today box
  let todayBox = document.querySelector('.ulboxgendiv[data-today="true"]');
  if (todayBox) {
    const todayTasks = todayBox.querySelectorAll(".lifromulbox");

    todayTasks.forEach((task, taskIndex) => {
      let taskText = task.querySelector(".userinputname h1").textContent;
      let emoji = task.querySelector(".iconforli").textContent;
      let isChecked = task.querySelector(".userinputcb").checked;

      // Create mobile bar item for today box (boxIndex 0)
      createMobileBarItem(taskText, emoji, todayBox, 0, taskIndex, isChecked);
      taskCount++;
    });
  }

  // Update title with count
  if (taskCount > 0) {
    allTasksTitle.innerHTML = `<h1>All Tasks</h1>`;
  }
}

// ------------------ EDIT MODE FUNCTIONS ------------------

// Function to toggle edit mode (show/hide trashbin icons)
function toggleEditMode(todoListPage) {
  isEditMode = !isEditMode;

  // Find all tasks in this specific todo list page
  const tasks = todoListPage.querySelectorAll(".lifromulbox");

  tasks.forEach((task, index) => {
    const checkboxContainer = task.querySelector("label");

    if (isEditMode) {
      // Store the current checkbox state
      const isChecked =
        task.classList.contains("lichecked") ||
        task.querySelector('input[type="checkbox"]')?.checked;

      // Replace checkbox with trashbin icon
      checkboxContainer.innerHTML = `
        <div class="trashbin-icon" data-task-index="${index}">
          <i class="fa-solid fa-trash-can"></i>
        </div>
      `;

      // Add click event to trashbin
      const trashbin = task.querySelector(".trashbin-icon");
      trashbin.addEventListener("click", function (e) {
        e.stopPropagation();
        deleteTaskItem(todoListPage, parseInt(this.dataset.taskIndex));
      });
    } else {
      // Restore checkbox
      const isChecked = task.classList.contains("lichecked");
      checkboxContainer.innerHTML = `
        <input type="checkbox" class="userinputcb" ${
          isChecked ? "checked" : ""
        }>
        <div></div>
      `;

      // Reattach checkbox event
      const checkbox = task.querySelector(".userinputcb");
      checkbox.addEventListener("change", function () {
        if (this.checked) {
          task.classList.add("lichecked");
          updateTaskDescription(task, true);
        } else {
          task.classList.remove("lichecked");
          updateTaskDescription(task, false);
        }

        // Sync with mobile bar
        const boxIndex = parseInt(todoListPage.dataset.boxIndex);
        const taskIndex = Array.from(tasks).indexOf(task);
        const mobileBarItem = findMobileBarItem(boxIndex, taskIndex);
        if (mobileBarItem) {
          const mobileCheckbox = mobileBarItem.querySelector(".userinputcb");
          mobileCheckbox.checked = this.checked;
          updateTaskDescription(mobileBarItem, this.checked);
        }

        saveToDos();
      });
    }
  });

  // Update the settings button icon based on edit mode
  const settingBtn = todoListPage.querySelector(".fa-sliders");
  if (settingBtn) {
    if (isEditMode) {
      settingBtn.style.color = "#ff2b2bff"; // Highlight when in edit mode
    } else {
      settingBtn.style.color = ""; // Reset color
    }
  }
}

// Function to delete a task item
function deleteTaskItem(todoListPage, taskIndex) {
  const tasks = todoListPage.querySelectorAll(".lifromulbox");
  const taskToDelete = tasks[taskIndex];

  if (taskToDelete) {
    // Get box index for mobile bar sync
    const boxIndex = parseInt(todoListPage.dataset.boxIndex);

    // Remove the task from the list
    taskToDelete.remove();

    // Remove from mobile bar
    const mobileBarItem = findMobileBarItem(boxIndex, taskIndex);
    if (mobileBarItem) {
      mobileBarItem.remove();
    }

    // Update task indices for remaining items in this box
    const remainingTasks = todoListPage.querySelectorAll(".lifromulbox");
    remainingTasks.forEach((task, newIndex) => {
      // Update trashbin indices if in edit mode
      const trashbin = task.querySelector(".trashbin-icon");
      if (trashbin) {
        trashbin.dataset.taskIndex = newIndex;
      }

      // Update mobile bar indices
      const mobileBarItem = findMobileBarItem(boxIndex, newIndex + 1); // Look for the next item
      if (mobileBarItem) {
        mobileBarItem.dataset.taskIndex = newIndex;
      }
    });

    // Update task count
    updateTaskCounts();
    saveToDos();
  }
}

// Function to exit edit mode when closing todo list page
function exitEditMode(todoListPage) {
  if (isEditMode) {
    toggleEditMode(todoListPage);
  }
  isEditMode = false;
}

// ------------------ SEARCH FUNCTIONS ------------------

// Function to highlight text
function highlightText(text, searchTerm) {
  if (!searchTerm.trim()) return text;

  const regex = new RegExp(`(${searchTerm})`, "gi");
  return text.replace(regex, '<span class="highlight">$1</span>');
}

// Function to search through all tasks
function searchTasks(searchTerm) {
  // Clear current mobile bar
  clearMobileBar();

  if (!searchTerm.trim()) {
    // If search is empty, show all tasks
    rebuildMobileBarFromAllTasks();
    return;
  }

  searchTerm = searchTerm.toLowerCase();
  let foundTasks = [];

  // Search in regular boxes (excluding Today box)
  document
    .querySelectorAll('.ulboxgendiv:not([data-today="true"])')
    .forEach((todoListPage, boxIndex) => {
      const tasks = todoListPage.querySelectorAll(".lifromulbox");

      tasks.forEach((task, taskIndex) => {
        let taskText = task
          .querySelector(".userinputname h1")
          .textContent.toLowerCase();
        let taskDesc = task
          .querySelector(".userinputname p")
          .textContent.toLowerCase();

        if (taskText.includes(searchTerm) || taskDesc.includes(searchTerm)) {
          foundTasks.push({
            element: task,
            todoListPage: todoListPage,
            boxIndex: boxIndex,
            taskIndex: taskIndex,
            taskText: task.querySelector(".userinputname h1").textContent,
            emoji: task.querySelector(".iconforli").textContent,
            isChecked: task.querySelector(".userinputcb").checked,
          });
        }
      });
    });

  // Search in Today box
  let todayBox = document.querySelector('.ulboxgendiv[data-today="true"]');
  if (todayBox) {
    const todayTasks = todayBox.querySelectorAll(".lifromulbox");

    todayTasks.forEach((task, taskIndex) => {
      let taskText = task
        .querySelector(".userinputname h1")
        .textContent.toLowerCase();
      let taskDesc = task
        .querySelector(".userinputname p")
        .textContent.toLowerCase();

      if (taskText.includes(searchTerm) || taskDesc.includes(searchTerm)) {
        foundTasks.push({
          element: task,
          todoListPage: todayBox,
          boxIndex: 0,
          taskIndex: taskIndex,
          taskText: task.querySelector(".userinputname h1").textContent,
          emoji: task.querySelector(".iconforli").textContent,
          isChecked: task.querySelector(".userinputcb").checked,
        });
      }
    });
  }

  // Display search results in mobile bar
  displaySearchResults(foundTasks, searchTerm);
}

// Function to display search results
function displaySearchResults(foundTasks, searchTerm) {
  const mobileBarHolder = document.getElementById("mobilebarholder");

  // Clear and add search results title
  clearMobileBar();
  const resultsTitle = document.createElement("div");
  resultsTitle.className = "mobilenavtitle";
  resultsTitle.innerHTML = `<h1>Found (${foundTasks.length})</h1>`;
  mobileBarHolder.appendChild(resultsTitle);

  if (foundTasks.length === 0) {
    const noResults = document.createElement("div");
    noResults.className = "no-results";
    noResults.innerHTML = `
      <div style="text-align: center; padding: 20px; color: #666;">
        <i class="fa-solid fa-search" style="font-size: 2rem; margin-bottom: 10px;"></i>
        <p class="cantfoundp">No tasks found matching "${searchTerm}"</p>
      </div>
    `;
    mobileBarHolder.appendChild(noResults);
    return;
  }

  // Create mobile bar items for each found task
  foundTasks.forEach((task, index) => {
    createSearchResultItem(task, index);
  });
}

// Function to create a search result item
function createSearchResultItem(task, index) {
  let newMobileBarItem = document.createElement("div");
  newMobileBarItem.className = "lifromulbox mobilebaritem search-result";
  newMobileBarItem.dataset.boxIndex = task.boxIndex;
  newMobileBarItem.dataset.taskIndex = task.taskIndex;

  // Highlight search term in task text
  let highlightedText = highlightText(task.taskText, searchInput.value);

  newMobileBarItem.innerHTML = `
    <div class="iconforli">${task.emoji || "📝"}</div>
    <div class="userinputname">
      <h1>${highlightedText}</h1>
      <p>${task.isChecked ? "Completed" : "Not Complete"}</p>
    </div>
    <label>
      <input type="checkbox" class="userinputcb" ${
        task.isChecked ? "checked" : ""
      }>
      <div></div>
    </label>
  `;

  // Add checkbox change event to sync with main list
  const checkbox = newMobileBarItem.querySelector(".userinputcb");
  checkbox.addEventListener("change", function () {
    // Find the corresponding task in the main list
    const mainTask = findMainTaskByIndices(task.boxIndex, task.taskIndex);
    if (mainTask) {
      const mainCheckbox = mainTask.querySelector(".userinputcb");
      mainCheckbox.checked = this.checked;

      // Update description in both places
      updateTaskDescription(mainTask, this.checked);
      updateTaskDescription(newMobileBarItem, this.checked);

      saveToDos(); // Save state to localStorage
    }
  });

  // Add click event to navigate to the todo list page
  newMobileBarItem.addEventListener("click", (e) => {
    // Don't trigger if clicking on checkbox or label
    if (
      !e.target.closest("label") &&
      !e.target.closest(".search-result-arrow")
    ) {
      task.todoListPage.style.display = "flex";

      // Scroll to the specific task in the list (optional)
      setTimeout(() => {
        task.element.scrollIntoView({ behavior: "smooth", block: "center" });
        // Add highlight effect to the found task
        task.element.style.backgroundColor = "#ffeb3b";
        setTimeout(() => {
          task.element.style.backgroundColor = "";
        }, 1000);
      }, 300);
    }
  });

  mobileBarHolder.appendChild(newMobileBarItem);
}

// ------------------ OPEN & CLOSE EDIT BOX ------------------
ulBoxDefault.addEventListener(
  "click",
  () => (ulEditBox.style.display = "flex")
);
ulBoxGen.addEventListener("click", () => (ulEditBox.style.display = "block"));
closeBtnFromUlBox.addEventListener(
  "click",
  () => (ulEditBox.style.display = "none")
);

// ------------------ ICON PICKER ------------------
iconRadios.forEach((radio) => {
  radio.addEventListener("change", () => {
    let emoji = radio.nextElementSibling.textContent.trim();
    topIcon.textContent = emoji;
    selectedEmoji = emoji;
  });
});

// ------------------ COLOR PICKER ------------------
colorRadios.forEach((radio) => {
  radio.addEventListener("change", () => {
    let colorBox = radio.nextElementSibling;
    selectedColor = getComputedStyle(colorBox)
      .getPropertyValue("--own-color")
      .trim();
  });
});

// ------------------ DEFAULT BOX SHOW/HIDE ------------------
function defaultShow() {
  let ulHolderLength = ulHolder.querySelectorAll(".ulbox").length;
  if (ulHolderLength === 0) {
    ulBoxDefault.style.display = "flex";
  } else {
    ulBoxDefault.style.display = "none";
  }
}
defaultShow();

// ------------------ CREATE UL BOX ------------------
ulBoxCreator.addEventListener("click", () => {
  ulBoxTemplate();
  boxName.value = "";
  saveToDos();
});

// ------------------ TEMPLATE FUNCTION ------------------
function ulBoxTemplate() {
  if (boxName.value === "") {
    boxName.style.border = "1.5px solid red";
    boxName.placeholder = "Type something...";
    return;
  }
  boxName.style.border = "none";
  boxName.placeholder = "What's it called?";

  // CREATE BOX
  let newUlBox = document.createElement("div");
  newUlBox.classList.add("ulbox");
  if (selectedColor) newUlBox.style.background = selectedColor;
  ulHolder.append(newUlBox);

  // Get box index
  const boxIndex = Array.from(ulHolder.querySelectorAll(".ulbox")).indexOf(
    newUlBox
  );

  // ICON
  let iconHolder = document.createElement("div");
  iconHolder.classList.add("iconholder");
  iconHolder.textContent = selectedEmoji || "⭐️";

  // TITLE
  let h1Text = document.createElement("h1");
  h1Text.classList.add("h1text");
  h1Text.textContent = boxName.value;

  // DESCRIPTION
  let pText = document.createElement("p");
  pText.textContent = "+0 Tasks";

  // DELETE BOX
  let deleteBox = document.createElement("div");
  deleteBox.classList.add("deletebox");
  deleteBox.style.display = "none";
  let iconDelete = document.createElement("i");
  iconDelete.classList.add("fa-solid", "fa-trash-can");
  deleteBox.appendChild(iconDelete);

  newUlBox.append(iconHolder, h1Text, pText, deleteBox);

  // CLOSE EDIT BOX
  ulEditBox.style.display = "none";
  ulBoxDefault.style.display = "none";

  // CREATE TODO LIST PAGE
  let toDoListPage = document.createElement("div");
  toDoListPage.classList.add("ulboxgendiv");
  document.body.append(toDoListPage);
  toDoListPage.style.background = selectedColor;
  toDoListPage.dataset.boxIndex = boxIndex; // Store box index

  let toDoListNav = document.createElement("div");
  toDoListNav.classList.add("navbar", "ulboxnav");

  let ulBoxGenDivCloseBtn = document.createElement("i");
  ulBoxGenDivCloseBtn.classList.add("fa-solid", "fa-circle-chevron-left");
  ulBoxGenDivCloseBtn.addEventListener("click", () => {
    // Exit edit mode when closing
    exitEditMode(toDoListPage);
    toDoListPage.style.display = "none";
  });

  let ulBoxGenDivSettingBtn = document.createElement("i");
  ulBoxGenDivSettingBtn.classList.add("fa-solid", "fa-sliders");
  ulBoxGenDivSettingBtn.addEventListener("click", () => {
    toggleEditMode(toDoListPage);
  });

  toDoListNav.append(ulBoxGenDivCloseBtn, ulBoxGenDivSettingBtn);

  let titleFromUlBox = document.createElement("div");
  titleFromUlBox.classList.add("titlefromulbox");

  let titleFromUlBoxH1 = document.createElement("h1");
  titleFromUlBoxH1.textContent = (selectedEmoji || "⭐️") + " " + boxName.value;

  let titleFromUlBoxNum = document.createElement("h1");
  titleFromUlBoxNum.textContent = "0";

  let titleFromUlBoxCreateBtn = document.createElement("div");
  titleFromUlBoxCreateBtn.classList.add("titlefromulboxcreatebtn");
  let titleFromUlBoxCreateBtnIcon = document.createElement("i");
  titleFromUlBoxCreateBtnIcon.classList.add("fa-solid", "fa-plus");
  titleFromUlBoxCreateBtn.append(titleFromUlBoxCreateBtnIcon);

  let liHolderFromUlBox = document.createElement("div");
  liHolderFromUlBox.classList.add("liholderfromulbox");

  // Create a scrollable container for the task list
  let liScrollContainer = document.createElement("div");
  liScrollContainer.classList.add("liscrollcontainer");
  liScrollContainer.appendChild(liHolderFromUlBox);

  titleFromUlBox.append(titleFromUlBoxH1, titleFromUlBoxNum);

  toDoListPage.append(
    toDoListNav,
    titleFromUlBox,
    liScrollContainer,
    titleFromUlBoxCreateBtn
  );

  // Hide the to-do list page initially
  toDoListPage.style.display = "none";

  // Add click event to show the to-do list page
  newUlBox.addEventListener("click", (e) => {
    if (isLongPressActive) {
      isLongPressActive = false;
      return;
    }
    toDoListPage.style.display = "flex";
  });

  // ------------------ ADD LIST ITEM FUNCTIONALITY ------------------
  titleFromUlBoxCreateBtn.addEventListener("click", () => {
    listCreatorHolder.style.display = "flex";
    currentLiHolder = liHolderFromUlBox;
    currentListEmoji = selectedEmoji || "⭐️";
    currentBoxIndex = boxIndex; // Store current box index
    listCreatorText.focus();
  });

  // ------------------ DELETE FUNCTION ------------------
  deleteBox.addEventListener("click", (e) => {
    e.stopPropagation();
    deleteWarningDiv.style.display = "flex";
    boxToDelete = newUlBox;

    let deleteWarningH1 = document.getElementById("deletewarningh1");
    let boxTitle = newUlBox.querySelector(".h1text").textContent;
    deleteWarningH1.textContent = "Delete " + boxTitle;

    // Count how many tasks this box has
    let taskCount = liHolderFromUlBox.querySelectorAll(".lifromulbox").length;
    let deleteWarningP = deleteWarningDiv.querySelector("p");
    deleteWarningP.textContent = `${taskCount} lists will be deleted. This cannot be undone.`;
  });

  deleteBtn.addEventListener("click", () => {
    if (boxToDelete) {
      const deletedBoxIndex = Array.from(
        ulHolder.querySelectorAll(".ulbox")
      ).indexOf(boxToDelete);
      boxToDelete.remove();
      toDoListPage.remove(); // Remove the todo list page

      // Update mobile bar
      updateMobileBarAfterDelete(deletedBoxIndex);

      boxToDelete = null;
      defaultShow();
      saveToDos();
    }
    deleteWarningDiv.style.display = "none";
    isLongPressActive = false;
  });

  cancelBtn.addEventListener("click", () => {
    boxToDelete = null;
    deleteWarningDiv.style.display = "none";
    isLongPressActive = false;
  });

  // ------------------ LONG PRESS TO SHOW DELETE ------------------
  let holdTimer = null;

  newUlBox.addEventListener("mousedown", startHold);
  newUlBox.addEventListener("touchstart", startHold);

  newUlBox.addEventListener("mouseup", stopHold);
  newUlBox.addEventListener("mouseleave", stopHold);
  newUlBox.addEventListener("touchend", stopHold);
  newUlBox.addEventListener("touchcancel", stopHold);

  function startHold() {
    holdTimer = setTimeout(() => {
      deleteBox.style.display = "flex";
      isLongPressActive = true;
    }, 300);
  }

  function stopHold() {
    clearTimeout(holdTimer);
    setTimeout(() => {
      isLongPressActive = false;
    }, 100);
  }

  defaultShow();
}

// ------------------ SAVE TO LOCALSTORAGE ------------------
function saveToDos() {
  let allBoxes = [];

  document.querySelectorAll(".ulbox").forEach((box, index) => {
    // Get the corresponding todo list page for this box
    let todoListPages = document.querySelectorAll(".ulboxgendiv");
    let todoListPage = todoListPages[index];

    // Collect all tasks from this box's list
    let tasks = [];
    if (todoListPage) {
      let listItems = todoListPage.querySelectorAll(".lifromulbox");
      listItems.forEach((item) => {
        const isChecked =
          item.classList.contains("lichecked") ||
          item.querySelector("input[type='checkbox']")?.checked;
        tasks.push({
          text: item.querySelector(".userinputname h1").textContent,
          description: item.querySelector(".userinputname p").textContent,
          emoji: item.querySelector(".iconforli").textContent,
          checked: isChecked,
        });
      });
    }

    allBoxes.push({
      emoji: box.querySelector(".iconholder").textContent,
      title: box.querySelector(".h1text").textContent,
      color: box.style.background,
      tasks: tasks,
    });
  });

  localStorage.setItem("todoboxs", JSON.stringify(allBoxes));
  updateTaskCounts();
}

// ------------------ LOAD FROM LOCALSTORAGE ------------------
function loadToDos() {
  let data = localStorage.getItem("todoboxs");
  if (!data) return;

  let boxes = JSON.parse(data);

  boxes.forEach((info, index) => {
    createLoadedBox(info, index);
  });
}

function createLoadedBox(info, boxIndex) {
  let newUlBox = document.createElement("div");
  newUlBox.classList.add("ulbox");
  newUlBox.style.background = info.color;

  let iconHolder = document.createElement("div");
  iconHolder.classList.add("iconholder");
  iconHolder.textContent = info.emoji;

  let h1Text = document.createElement("h1");
  h1Text.classList.add("h1text");
  h1Text.textContent = info.title;

  let pText = document.createElement("p");
  pText.textContent = `+${info.tasks ? info.tasks.length : 0} Tasks`;

  let deleteBox = document.createElement("div");
  deleteBox.classList.add("deletebox");
  deleteBox.style.display = "none";

  let iconDelete = document.createElement("i");
  iconDelete.classList.add("fa-solid", "fa-trash-can");

  deleteBox.appendChild(iconDelete);
  newUlBox.append(iconHolder, h1Text, pText, deleteBox);

  ulHolder.append(newUlBox);

  let toDoListPage = document.createElement("div");
  toDoListPage.classList.add("ulboxgendiv");
  document.body.append(toDoListPage);
  toDoListPage.style.background = info.color;
  toDoListPage.dataset.boxIndex = boxIndex;

  let toDoListNav = document.createElement("div");
  toDoListNav.classList.add("navbar", "ulboxnav");

  let ulBoxGenDivCloseBtn = document.createElement("i");
  ulBoxGenDivCloseBtn.classList.add("fa-solid", "fa-circle-chevron-left");
  ulBoxGenDivCloseBtn.addEventListener("click", () => {
    // Exit edit mode when closing
    exitEditMode(toDoListPage);
    toDoListPage.style.display = "none";
  });

  let ulBoxGenDivSettingBtn = document.createElement("i");
  ulBoxGenDivSettingBtn.classList.add("fa-solid", "fa-sliders");
  ulBoxGenDivSettingBtn.addEventListener("click", () => {
    toggleEditMode(toDoListPage);
  });

  toDoListNav.append(ulBoxGenDivCloseBtn, ulBoxGenDivSettingBtn);

  let titleFromUlBox = document.createElement("div");
  titleFromUlBox.classList.add("titlefromulbox");

  let titleFromUlBoxH1 = document.createElement("h1");
  titleFromUlBoxH1.textContent = info.emoji + " " + info.title;

  let titleFromUlBoxNum = document.createElement("h1");
  titleFromUlBoxNum.textContent = info.tasks
    ? info.tasks.length.toString()
    : "0";

  let titleFromUlBoxCreateBtn = document.createElement("div");
  titleFromUlBoxCreateBtn.classList.add("titlefromulboxcreatebtn");
  let titleFromUlBoxCreateBtnIcon = document.createElement("i");
  titleFromUlBoxCreateBtnIcon.classList.add("fa-solid", "fa-plus");
  titleFromUlBoxCreateBtn.append(titleFromUlBoxCreateBtnIcon);

  let liHolderFromUlBox = document.createElement("div");
  liHolderFromUlBox.classList.add("liholderfromulbox");

  // Create a scrollable container for the task list
  let liScrollContainer = document.createElement("div");
  liScrollContainer.classList.add("liscrollcontainer");
  liScrollContainer.appendChild(liHolderFromUlBox);

  // Create saved tasks for this box
  if (info.tasks && info.tasks.length > 0) {
    info.tasks.forEach((task, taskIndex) => {
      let newLi = document.createElement("div");
      newLi.className = "lifromulbox";
      if (task.checked) {
        newLi.classList.add("lichecked");
      }

      newLi.innerHTML = `
        <div class="iconforli">${task.emoji || "📝"}</div>
        <div class="userinputname">
          <h1>${task.text}</h1>
          <p>${task.description}</p>
        </div>
        <label>
          <input type="checkbox" class="userinputcb" ${
            task.checked ? "checked" : ""
          }>
          <div></div>
        </label>
      `;

      liHolderFromUlBox.append(newLi);

      // Add checkbox change event for loaded tasks
      const checkbox = newLi.querySelector(".userinputcb");
      checkbox.addEventListener("change", function () {
        if (this.checked) {
          newLi.classList.add("lichecked");
        } else {
          newLi.classList.remove("lichecked");
        }
        updateTaskDescription(newLi, this.checked);
        saveToDos();

        // Sync with mobile bar
        const mobileBarItem = findMobileBarItem(boxIndex, taskIndex);
        if (mobileBarItem) {
          const mobileCheckbox = mobileBarItem.querySelector(".userinputcb");
          mobileCheckbox.checked = this.checked;
          updateTaskDescription(mobileBarItem, this.checked);
        }
      });

      // Add to mobile bar for loaded tasks
      createMobileBarItem(
        task.text,
        task.emoji || "📝",
        toDoListPage,
        boxIndex,
        taskIndex,
        task.checked
      );
    });
  }

  titleFromUlBox.append(titleFromUlBoxH1, titleFromUlBoxNum);

  toDoListPage.append(
    toDoListNav,
    titleFromUlBox,
    liScrollContainer,
    titleFromUlBoxCreateBtn
  );

  toDoListPage.style.display = "none";

  newUlBox.addEventListener("click", (e) => {
    if (isLongPressActive) {
      isLongPressActive = false;
      return;
    }
    toDoListPage.style.display = "flex";
  });

  // ------------------ ADD LIST ITEM FUNCTIONALITY (for loaded boxes) ------------------
  titleFromUlBoxCreateBtn.addEventListener("click", () => {
    listCreatorHolder.style.display = "flex";
    currentLiHolder = liHolderFromUlBox;
    currentListEmoji = info.emoji;
    currentBoxIndex = boxIndex;
    listCreatorText.focus();
  });

  // DELETE
  deleteBox.addEventListener("click", (e) => {
    e.stopPropagation();
    deleteWarningDiv.style.display = "flex";
    boxToDelete = newUlBox;

    let deleteWarningH1 = document.getElementById("deletewarningh1");
    let boxTitle = newUlBox.querySelector(".h1text").textContent;
    deleteWarningH1.textContent = "Delete " + boxTitle;

    // Count how many tasks this box has
    let taskCount = liHolderFromUlBox.querySelectorAll(".lifromulbox").length;
    let deleteWarningP = deleteWarningDiv.querySelector("p");
    deleteWarningP.textContent = `${taskCount} lists will be deleted. This cannot be undone.`;
  });

  deleteBtn.addEventListener("click", () => {
    if (boxToDelete) {
      const deletedBoxIndex = Array.from(
        ulHolder.querySelectorAll(".ulbox")
      ).indexOf(boxToDelete);
      boxToDelete.remove();
      toDoListPage.remove(); // Remove the todo list page

      // Update mobile bar
      updateMobileBarAfterDelete(deletedBoxIndex);

      boxToDelete = null;
      defaultShow();
      saveToDos();
    }
    deleteWarningDiv.style.display = "none";
    isLongPressActive = false;
  });

  cancelBtn.addEventListener("click", () => {
    boxToDelete = null;
    deleteWarningDiv.style.display = "none";
    isLongPressActive = false;
  });

  // HOLD TO SHOW DELETE
  let holdTimer = null;

  function startHold() {
    holdTimer = setTimeout(() => {
      deleteBox.style.display = "flex";
      isLongPressActive = true;
    }, 500);
  }

  function stopHold() {
    clearTimeout(holdTimer);
    setTimeout(() => {
      isLongPressActive = false;
    }, 100);
  }

  newUlBox.addEventListener("mousedown", startHold);
  newUlBox.addEventListener("touchstart", startHold);
  newUlBox.addEventListener("mouseup", stopHold);
  newUlBox.addEventListener("mouseleave", stopHold);
  newUlBox.addEventListener("touchend", stopHold);
  newUlBox.addEventListener("touchcancel", stopHold);

  defaultShow();
}

// ------------------ LIST CREATOR POPUP ------------------
listCreatorCloseBtn.addEventListener("click", () => {
  listCreatorHolder.style.display = "none";
  listCreatorText.value = "";
});

listCreatorCreateBtn.addEventListener("click", () => {
  let taskText = listCreatorText.value.trim();

  if (taskText === "") {
    listCreatorText.style.border = "1.5px solid red";
    listCreatorText.placeholder = "Type something...";
    return;
  }

  listCreatorText.style.border = "none";
  listCreatorText.placeholder = "What to do?";

  let newLi = document.createElement("div");
  newLi.className = "lifromulbox";

  newLi.innerHTML = `
    <div class="iconforli">${currentListEmoji || "📝"}</div>
    <div class="userinputname">
      <h1>${taskText}</h1>
      <p>Not Complete</p>
    </div>
    <label>
      <input type="checkbox" class="userinputcb">
      <div></div>
    </label>
  `;

  currentLiHolder.append(newLi);

  // Get the current task index (position in the list)
  const taskIndex = currentLiHolder.children.length - 1;

  // Add checkbox change event
  const checkbox = newLi.querySelector(".userinputcb");
  checkbox.addEventListener("change", function () {
    if (this.checked) {
      newLi.classList.add("lichecked");
    } else {
      newLi.classList.remove("lichecked");
    }
    updateTaskDescription(newLi, this.checked);

    // Sync with mobile bar
    const mobileBarItem = findMobileBarItem(currentBoxIndex, taskIndex);
    if (mobileBarItem) {
      const mobileCheckbox = mobileBarItem.querySelector(".userinputcb");
      mobileCheckbox.checked = this.checked;
      updateTaskDescription(mobileBarItem, this.checked);
    }
    saveToDos();
  });

  listCreatorHolder.style.display = "none";
  listCreatorText.value = "";

  // Add the task to mobile bar
  let todoListPage = currentLiHolder.closest(".ulboxgendiv");
  if (todoListPage && mobileBarHolder) {
    const boxIndex = parseInt(todoListPage.dataset.boxIndex);
    createMobileBarItem(
      taskText,
      currentListEmoji || "📝",
      todoListPage,
      boxIndex,
      taskIndex,
      false
    );
  }

  saveToDos();
});

// Enter key to submit
listCreatorText.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    listCreatorCreateBtn.click();
  }
});

// ------------------ UPDATE TASK COUNTS ------------------
function updateTaskCounts() {
  document.querySelectorAll(".ulbox").forEach((box, index) => {
    let todoListPages = document.querySelectorAll(".ulboxgendiv");
    let todoListPage = todoListPages[index];

    if (todoListPage) {
      let taskCount = todoListPage.querySelectorAll(".lifromulbox").length;
      let pText = box.querySelector("p");
      pText.textContent = `+${taskCount} Tasks`;

      let titleNum = todoListPage.querySelector(
        ".titlefromulbox h1:last-child"
      );
      if (titleNum) {
        titleNum.textContent = taskCount.toString();
      }
    }
  });
}

// ------------------ SETUP CHECKBOX SAVING ------------------
function setupTaskCheckboxes() {
  document.addEventListener("change", (e) => {
    if (e.target.classList.contains("userinputcb")) {
      saveToDos();
    }
  });
}

// ------------------ CLICK OUTSIDE TO HIDE DELETE ICON ------------------
document.addEventListener("click", (e) => {
  const allDeleteBoxes = document.querySelectorAll(".deletebox");

  allDeleteBoxes.forEach((deleteBox) => {
    if (
      !deleteBox.contains(e.target) &&
      !deleteBox.parentElement.contains(e.target) &&
      !deleteWarningDiv.contains(e.target)
    ) {
      deleteBox.style.display = "none";
    }
  });
});

// ------------------ SCROLL / SWIPE ------------------
let isDown = false;
let startX;
let scrollLeft;

ulHolder.addEventListener("mousedown", (e) => {
  isDown = true;
  startX = e.pageX - ulHolder.offsetLeft;
  scrollLeft = ulHolder.scrollLeft;
});
ulHolder.addEventListener("mouseleave", () => (isDown = false));
ulHolder.addEventListener("mouseup", () => (isDown = false));
ulHolder.addEventListener("mousemove", (e) => {
  if (!isDown) return;
  e.preventDefault();
  const x = e.pageX - ulHolder.offsetLeft;
  const walk = (x - startX) * 2;
  ulHolder.scrollLeft = scrollLeft - walk;
});

ulHolder.addEventListener("touchstart", (e) => {
  isDown = true;
  startX = e.touches[0].pageX - ulHolder.offsetLeft;
  scrollLeft = ulHolder.scrollLeft;
});
ulHolder.addEventListener("touchend", () => (isDown = false));
ulHolder.addEventListener("touchmove", (e) => {
  if (!isDown) return;
  const x = e.touches[0].pageX - ulHolder.offsetLeft;
  const walk = (x - startX) * 2;
  ulHolder.scrollLeft = scrollLeft - walk;
});

// ------------------ SEARCH EVENT LISTENERS ------------------
searchInput.addEventListener("input", (e) => {
  searchTasks(e.target.value);

  // Show/hide clear button
  if (e.target.value.trim()) {
    clearSearchBtn.style.display = "flex";
  } else {
    clearSearchBtn.style.display = "none";
  }
});

clearSearchBtn.addEventListener("click", () => {
  searchInput.value = "";
  searchInput.focus();
  clearSearchBtn.style.display = "none";
  searchTasks(""); // Show all tasks
});

// ------------------ MOBILE NAV RESIZE WITH SNAP ------------------



// Add CSS to prevent text selection
const preventSelectionStyle = document.createElement("style");
preventSelectionStyle.textContent = `
  * {
    -webkit-user-select: none;
    -moz-user-select: none;
    -ms-user-select: none;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
    -webkit-touch-callout: none;
  }
  
  input,
  textarea {
    -webkit-user-select: text;
    -moz-user-select: text;
    -ms-user-select: text;
    user-select: text;
  }
`;

document.head.appendChild(preventSelectionStyle);

// Prevent context menu
document.addEventListener("contextmenu", function (e) {
  e.preventDefault();
  return false;
});

// Prevent copy, cut, paste shortcuts
document.addEventListener("keydown", function (e) {
  if (
    e.ctrlKey &&
    (e.key === "c" || e.key === "x" || e.key === "v" || e.key === "a")
  ) {
    e.preventDefault();
    return false;
  }
});

// -----------------------------Time------------------------------
const greetingTitle = document.getElementById("greetingtitle");

function updateGreeting() {
  const hour = new Date().getHours();
  let greeting = "";

  if (hour >= 5 && hour < 12) {
    greeting = "☀️Good morning!";
  } else if (hour >= 12 && hour < 17) {
    greeting = "🌤️Good afternoon!";
  } else if (hour >= 17 && hour < 21) {
    greeting = "🌇Good evening!";
  } else {
    greeting = "🌑Good night!";
  }

  greetingTitle.textContent = greeting;
}

updateGreeting();
setInterval(updateGreeting, 60 * 1000);

// Get DOM elements
let settingPageBtn = document.getElementById("settingpagebtn");
let settingPage = document.getElementById("settingpage");
let settingPageCloseBtn = document.getElementById("settingpageclostbtn"); // Using your ID with typo
let saveThemeBtn = document.getElementById("savethemebtn");

// Get color buttons
let Color1 = document.getElementById("color1");
let Color2 = document.getElementById("color2");
let Color3 = document.getElementById("color3");
let Color4 = document.getElementById("color4");
let Color5 = document.getElementById("color5");
let Color6 = document.getElementById("color6");
let Color7 = document.getElementById("color7");
let Color8 = document.getElementById("color8");

// Store the current and preview themes
let currentTheme = {
  bgDark: "#FFCACB"  // Default theme
};

let previewTheme = {
  bgDark: "#FFCACB"  // Temporary preview theme
};

// Color palette mapping
const colorPalette = {
  color1: "#FFCACB",
  color2: "#FFD5A6",
  color3: "#F5E79F",
  color4: "#BEF6BA",
  color5: "#EFD6FF",
  color6: "#B9E6FF",
  color7: "#A8ECE9",
  color8: "#F98B6F"
};

// Function to apply theme to the page
function applyTheme(theme) {
  document.documentElement.style.setProperty("--bg-dark", theme.bgDark);
}

// Function to update preview theme (temporary)
function updatePreviewTheme(color) {
  previewTheme.bgDark = color;
  applyTheme(previewTheme);
}

// Function to save theme permanently
function saveTheme() {
  currentTheme.bgDark = previewTheme.bgDark;
  
  // Save to localStorage (using correct property names)
  localStorage.setItem("savedTheme", JSON.stringify(currentTheme));
  
  // Apply the saved theme
  applyTheme(currentTheme);
  
  // Close settings page
  settingPage.style.display = "none";
}

// Function to cancel theme changes
function cancelThemeChanges() {
  // Revert back to current theme
  applyTheme(currentTheme);
  // Reset preview to match current
  previewTheme.bgDark = currentTheme.bgDark;
  // Close settings page
  settingPage.style.display = "none";
}

// Load saved theme on page load
function loadSavedTheme() {
  const saved = localStorage.getItem("savedTheme");
  if (saved) {
    try {
      currentTheme = JSON.parse(saved);
      previewTheme = { ...currentTheme }; // Copy to preview
      applyTheme(currentTheme);
    } catch (e) {
      console.error("Error loading saved theme:", e);
      // Keep default theme
      applyTheme(currentTheme);
    }
  }
}

// When opening settings page
settingPageBtn.addEventListener("click", () => {
  // Reset preview to current theme when opening settings
  previewTheme = { ...currentTheme };
  applyTheme(previewTheme); // Apply preview theme
  settingPage.style.display = "flex";
});

// Close button - discard changes
settingPageCloseBtn.addEventListener("click", cancelThemeChanges);

// Save Theme button - permanently apply changes
saveThemeBtn.addEventListener("click", saveTheme);

// Color button event listeners for PREVIEW only
Color1.addEventListener("click", () => updatePreviewTheme(colorPalette.color1));
Color2.addEventListener("click", () => updatePreviewTheme(colorPalette.color2));
Color3.addEventListener("click", () => updatePreviewTheme(colorPalette.color3));
Color4.addEventListener("click", () => updatePreviewTheme(colorPalette.color4));
Color5.addEventListener("click", () => updatePreviewTheme(colorPalette.color5));
Color6.addEventListener("click", () => updatePreviewTheme(colorPalette.color6));
Color7.addEventListener("click", () => updatePreviewTheme(colorPalette.color7));
Color8.addEventListener("click", () => updatePreviewTheme(colorPalette.color8));

// Load theme when page loads
window.addEventListener("DOMContentLoaded", loadSavedTheme);

// ------------------ MOBILE TOUCH SCROLLING FOR TODO LIST ------------------
function setupMobileTouchScrolling() {
  const todoListPages = document.querySelectorAll('.ulboxgendiv');
  
  todoListPages.forEach((page) => {
    const liHolder = page.querySelector('.liholderfromulbox');
    if (!liHolder) return;
    
    let isScrolling = false;
    let startY = 0;
    let startScrollTop = 0;
    
    // Touch events for smooth scrolling
    liHolder.addEventListener('touchstart', function(e) {
      isScrolling = true;
      startY = e.touches[0].pageY;
      startScrollTop = this.scrollTop;
      this.style.scrollSnapType = 'none'; // Disable snap during manual scroll
    }, { passive: true });
    
    liHolder.addEventListener('touchmove', function(e) {
      if (!isScrolling) return;
      
      const y = e.touches[0].pageY;
      const walk = (startY - y) * 1.5; // Multiply for smoother scrolling
      
      this.scrollTop = startScrollTop + walk;
      
      // Prevent page scroll when scrolling inside the container
      if (this.scrollTop > 0 || this.scrollTop < this.scrollHeight - this.offsetHeight) {
        e.preventDefault();
      }
    }, { passive: false });
    
    liHolder.addEventListener('touchend', function() {
      isScrolling = false;
      // Re-enable snap after a short delay
      setTimeout(() => {
        this.style.scrollSnapType = 'y proximity';
      }, 100);
    });
    
    // Add momentum scrolling with CSS
    liHolder.style.cssText += `
      scroll-behavior: smooth;
      -webkit-overflow-scrolling: touch;
      overscroll-behavior: contain;
    `;
  });
}

// Call this function after creating or loading todo list pages
setupMobileTouchScrolling();