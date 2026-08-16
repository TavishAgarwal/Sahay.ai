"""Run the deterministic daily maturity-transition check.

Schedule this script once per day in the production host. It logs transitions;
the production follow-up should prompt the now-adult learner to ratify or delete
historical data.
"""

import asyncio
import os

from src.compliance.maturity import run_maturity_check


async def main() -> None:
    result = await run_maturity_check(
        os.environ.get("DATABASE_URL", "postgresql://sahay:sahay@localhost:5432/sahay")
    )
    print(result)


if __name__ == "__main__":
    asyncio.run(main())
