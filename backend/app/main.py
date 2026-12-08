import uvicorn
from fastapi import FastAPI, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.common.business_error import AppError, AppErrorType
from app.common.constants.messages import Messages
from app.core.config import settings
from app.core.logging_config import setup_logging
from app.routers.v1 import api_router
from app.schemas.shared.api_base_response import ApiBaseResponse
from app.settings.app_lifespan import lifespan
from app.settings.cors import setup_app_cors

setup_logging()
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    lifespan=lifespan,
)
setup_app_cors(app)
app.include_router(api_router)


@app.exception_handler(RequestValidationError)
async def request_validation_exception_handler(
    _: Request,
    __: RequestValidationError,
) -> JSONResponse:
    response = Response(status_code=422)
    result = ApiBaseResponse[dict[str, str], AppError].error_response(
        error_message=AppError(
            error_type=AppErrorType.VALIDATION_ERROR,
            error_message=Messages.VALIDATION_ERROR,
        ),
        response=response,
        status_code=422,
    )
    return JSONResponse(
        status_code=response.status_code,
        content=result.model_dump(mode="json"),
    )


@app.get("/", include_in_schema=False)
async def root() -> dict[str, str]:
    return {"message": f"{settings.APP_NAME} is running"}


if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host=settings.API_HOST,
        port=settings.API_PORT,
        reload=True,
    )
