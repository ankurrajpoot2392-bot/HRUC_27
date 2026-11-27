

import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

import { useAuth } from '../../../shared/auth/useAuth';
import HrucBrand from '../../../shared/components/HrucBrand';
import { getSignInState } from '../../../shared/auth/entraAuth';
import { getLandingPage } from '../../../api/userApi';
import { activateAuthRole } from '../../../shared/auth/authSession';

const LoginPage: React.FC = () => {
  const {
    login,
    user,
    isLoading,
    isSigningIn,
    canRetrySignIn,
    error: authError,
  } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  // Prevent the login effect from processing the same user twice.
  const roleHandledForUser = React.useRef<string | number | null>(null);

  const requestedLocation = (
    location.state as {
      from?: {
        pathname?: string;
        search?: string;
        hash?: string;
      };
    }
  )?.from;

  const from = requestedLocation?.pathname
    ? requestedLocation.pathname +
      (requestedLocation.search ?? '') +
      (requestedLocation.hash ?? '')
    : '/applications';

  // Wait until the database profile has finished loading.
  React.useEffect(() => {
    if (!user || user.dbRoles === undefined) return;

    // Prevent processing the same authenticated user again.
    if (roleHandledForUser.current === user.id) return;

    const assignedRoles = user.dbRoles;

    // Activate the first assigned role automatically.
    if (assignedRoles.length > 0) {
      roleHandledForUser.current = user.id;

      const firstRole = assignedRoles[0];

      const session = activateAuthRole(firstRole.roleCode);

      if (session) {
        navigate(
          getLandingPage(session.user.role, from),
          { replace: true }
        );
      }

      return;
    }

    // User has no assigned database roles.
    roleHandledForUser.current = user.id;

    navigate('/applications', { replace: true });

  }, [user?.id, user?.dbRoles, navigate, from]);

  const isResolvingProfile =
    !!user && user.dbRoles === undefined;

  const handleSignIn = async () => {
    const current = getSignInState();

    if (isLoading || isResolvingProfile) return;

    if (current.phase !== 'idle' && !current.canRetry) return;

    try {
      await login(
        current.canRetry ? { retry: true } : undefined
      );
    } catch {
      // AuthContext handles authentication errors.
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (
      isLoading ||
      isResolvingProfile ||
      (isSigningIn && !canRetrySignIn)
    ) {
      return;
    }

    void handleSignIn();
  };

  const buttonLabel = isLoading
    ? 'Checking sign-in...'
    : isResolvingProfile
    ? 'Loading your profile...'
    : isSigningIn && !canRetrySignIn
    ? 'Signing in...'
    : 'Sign in with Microsoft';

  return (
    <div className="grid min-h-svh grid-cols-1 gap-0 bg-white min-[1000px]:grid-cols-[63.5fr_36.5fr]">

      <section className="flex flex-col gap-10 rounded-br-[48px] rounded-bl-[48px] bg-linear-to-r from-brand-deep to-brand-purple px-6 py-8 text-white sm:p-10 min-[1000px]:gap-[clamp(16px,3vh,56px)] min-[1000px]:rounded-l-none min-[1000px]:rounded-r-[100px] min-[1000px]:px-[clamp(32px,3.125vw,60px)] min-[1000px]:py-[clamp(20px,4vh,60px)]">

        <div className="flex items-center gap-5 min-[1000px]:pt-[clamp(0px,1vh,20px)] [&_.hruc-symbol]:h-[clamp(56px,12vh,96px)] [&_.hruc-symbol]:w-[80px] [&_.hruc-symbol_svg]:h-full [&_.hruc-symbol_svg]:w-full [&_.hruc-copy]:border-l-2 [&_.hruc-copy]:border-white [&_.hruc-copy]:py-2 [&_.hruc-copy]:pl-5 [&_.hruc-word]:text-[44px] [&_.hruc-name]:text-[7px] [&_.hruc-name]:tracking-normal [&_.hruc-product]:hidden sm:[&_.hruc-word]:text-[54px]">

          <HrucBrand product="Temporary Staffing" />

        </div>

        <div className="max-w-[940px] min-[1000px]:pr-20">

          <h1 className="my-6 max-w-[820px] text-[34px] leading-tight font-extrabold tracking-[-.9px] sm:text-[44px] min-[1000px]:text-[clamp(36px,2.65vw,52px)] min-[1000px]:leading-[1.4]">
            HRUC Hub
          </h1>

        </div>

      </section>

      <section
        className="flex min-w-0 items-center justify-center px-6 py-8 min-[1000px]:px-0 min-[1000px]:py-10"
        aria-labelledby="sign-in-heading"
      >

        <div className="box-border w-full max-w-[620px] rounded-[28px] border-2 border-solid border-[#dae1eb] bg-white px-6 py-10 text-center shadow-[0_2px_12px_#172b4d1a] sm:rounded-[40px] sm:px-8 min-[1000px]:w-[min(620px,44vw)] min-[1000px]:shrink-0 min-[1000px]:-translate-x-[12%] min-[1000px]:px-[clamp(24px,4.1vw,80px)] min-[1000px]:pt-16 min-[1000px]:pb-12">

          <h2
            id="sign-in-heading"
            className="mt-0 mb-3 text-[32px] font-bold tracking-tight text-[#090909]"
          >
            Sign In
          </h2>

          <p className="mx-auto mt-0 mb-8 max-w-[340px] text-sm leading-normal text-[#737373]">
            Sign in with your HRUC Microsoft account to access the service.
          </p>

          <form onSubmit={handleSubmit}>

            {authError && (
              <div
                className="mb-4 rounded-lg border border-solid border-red-200 bg-red-50 p-3 text-left text-sm wrap-anywhere text-red-800"
                role="alert"
              >
                {authError}
              </div>
            )}

            <button
              type="submit"
              className="mt-[7px] min-h-[50px] w-full rounded-xl border-0 bg-linear-to-r from-brand-purple to-brand-deep px-4 py-3 text-base font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand-purple disabled:cursor-wait disabled:opacity-65"
              disabled={
                (isSigningIn && !canRetrySignIn) ||
                isLoading ||
                isResolvingProfile
              }
            >
              {buttonLabel}
            </button>

          </form>

          <div className="mt-[18px] text-xs leading-[1.6] text-[#737373]">
            Use your organisation account. Contact the HRUC administrator if you need access.
          </div>

        </div>

      </section>

    </div>
  );
};

export default LoginPage;
