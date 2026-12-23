import { combineReducers, configureStore } from "@reduxjs/toolkit";
import authReducer from "../features/auth/authSlice";
import categoryReducer from "../features/categories/categorySlice";
import taskReducer from "../features/tasks/taskSlice";
import notificationReducer from "../features/notifications/notificationSlice";
import workspaceReducer from "../features/workspaces/workspaceSlice";
import commentReducer from "../features/comments/commentSlice";
import noteReducer from "../features/notes/noteSlice";

const appReducer = combineReducers({
  auth: authReducer,
  categories: categoryReducer,
  tasks: taskReducer,
  notifications: notificationReducer,
  workspaces: workspaceReducer,
  comments: commentReducer,
  notes: noteReducer,
});

const rootReducer = (state, action) => {
  if (
    action.type === "auth/logout/fulfilled" ||
    action.type === "auth/deleteAccount/fulfilled"
  ) {
    try {
      localStorage.removeItem("currentWorkspace");
    } catch {
      // Ignore storage errors
    }
    return appReducer(
      state ? { auth: { ...state.auth, isAuthChecked: true } } : undefined,
      action,
    );
  }
  return appReducer(state, action);
};

export const store = configureStore({
  reducer: rootReducer,
});
