import { useDispatch, useSelector } from "react-redux";

import type { AppDispatch, RootState } from "./index";

/** Типизированный `useDispatch` для всего приложения. */
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();

/** Типизированный `useSelector` для всего приложения. */
export const useAppSelector = useSelector.withTypes<RootState>();
