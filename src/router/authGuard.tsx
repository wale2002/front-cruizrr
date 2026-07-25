import { useEffect, useState } from "react";
import { Center, Loader } from "@mantine/core";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import { authService, authStorage } from "@/api/services";
import { notifyErrorOnce } from "@/api/notify";
import { logoutAuth, refreshSession } from "@/store/reducers/auth.reducer";
import type { AppDispatch, RootState } from "@/store/store";
import { ROUTES } from "@/utils/constants";

const AuthGuard = () => {
  const dispatch = useDispatch<AppDispatch>();
  const location = useLocation();
  const persistedToken = useSelector((state: RootState) => state.auth.token);
  const session = useSelector((state: RootState) => state.auth.session);
  const navigation = useSelector((state: RootState) => state.auth.navigation);
  const token = persistedToken || authStorage.getUserToken();
  const [checking, setChecking] = useState(Boolean(token));

  useEffect(() => {
    if (!token) {
      setChecking(false);
      return;
    }

    let active = true;
    authService
      .session(token)
      .then((response) => {
        if (!active) return;
        authStorage.setUserToken(token);
        dispatch(refreshSession(response.data));
      })
      .catch((error) => {
        if (!active) return;
        authStorage.clear();
        dispatch(logoutAuth());
        notifyErrorOnce(error);
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
    };
  }, [dispatch, token]);

  if (checking) {
    return (
      <Center h="100vh">
        <Loader size="sm" color="dark" />
      </Center>
    );
  }

  if (!token) return <Navigate to={ROUTES.LOGIN} replace state={{ from: location }} />;

  const profileRequiredRoutes = [
    ROUTES.ACTIVITY,
    ROUTES.RIDE,
    ROUTES.RIDE_SUCCESS,
    ROUTES.OFFERS,
    ROUTES.CHAT,
  ];
  if (profileRequiredRoutes.includes(location.pathname) && session && !session.profileComplete) {
    return <Navigate to={ROUTES.HOME} replace />;
  }

  const driverOnlyRoutes = [ROUTES.DRIVER, ROUTES.BOOKING];
  if (driverOnlyRoutes.includes(location.pathname) && session && !session.profileComplete) {
    return <Navigate to={ROUTES.HOME} replace />;
  }
  if (
    driverOnlyRoutes.includes(location.pathname) &&
    navigation &&
    !navigation.driverModeEnabled
  ) {
    return <Navigate to={ROUTES.ONBOARDING} replace />;
  }

  return <Outlet />;
};

export default AuthGuard;
