import { combineReducers, configureStore } from "@reduxjs/toolkit";
import userReducer from "./user/userSlice";
import { persistReducer, persistStore } from "redux-persist";
import storage from "redux-persist/lib/storage";

// Only the signed-in user survives a reload; loading and error flags do not.
const userPersistConfig = {
    key: 'user',
    storage,
    version: 1,
    whitelist: ['currentUser']
};

const rootReducer = combineReducers({
  user: persistReducer(userPersistConfig, userReducer)
});

export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({ serializableCheck: false }),
});

export const persistor = persistStore(store);
