#!/bin/sh

passed_counter=0
failed_counter=0

TARGET="https://192.168.122.1:5000"
COOKIE_JAR="$(mktemp -u).curl_cookies.txt"

post_endpoint() {
  path=$1
  data=$2
  expected_result=$3

  endpoint="$TARGET$path"

  output="$(curl -s --insecure $endpoint -d "$data" -b "$COOKIE_JAR" -c "$COOKIE_JAR")"

  if [ "$output" = "$expected_result" ]; then
    echo PASSED "\t$endpoint" "$data"
#    echo "\t$output == $expected_result"

    passed_counter=$(expr $passed_counter + 1)
  else
    echo FAILED "\t$endpoint" "$data"
    echo "\t$output != $expected_result"
    failed_counter=$(expr $failed_counter + 1)
  fi;
}

get_endpoint() {
  path=$1
  expected_result=$2

  endpoint="$TARGET$path"

  output="$(curl -s --insecure $endpoint -b "$COOKIE_JAR" -c "$COOKIE_JAR")"

  if [ "$output" = "$expected_result" ]; then
    echo PASSED "\t$endpoint"
#    echo "\t$output == $expected_result"

    passed_counter=$(expr $passed_counter + 1)
  else
    echo FAILED "\t$endpoint"
    echo "\t$output != $expected_result"
    failed_counter=$(expr $failed_counter + 1)
  fi;
}


summary() {
  echo "--- SUMMARY ---"
  echo "PASSED: $passed_counter"
  echo "FAILED: $failed_counter"
}

LOGIN="$(mktemp -u XXXXXXXXXXXX)"
PASSWORD="$(mktemp -u XXXXXXXX)"
PASSWORD2="$PASSWORD"_changed


# Brak przywilejów
get_endpoint "/api/logout" '{"api_status":"FAILED","data":{},"message":"Unauthorized"}'


# Podstawowe funkcje
post_endpoint "/api/register" "login=$LOGIN&password=$PASSWORD" '{"api_status":"OK","data":{}}'
post_endpoint "/api/login" "login=$LOGIN&password=$PASSWORD" '{"api_status":"OK","data":{},"message":"Logged in successfully, cookie set"}'

EXAMPLE_3="$LOGIN"_example3
get_endpoint "/api/own_module_progress" '{"api_status":"OK","data":{}}'

post_endpoint "/api/sql" "query=SELECT * FROM Users;" '{"api_status":"FAILED","data":{},"message":"Unauthorized"}'

post_endpoint "/api/change_password" "" '{"api_status":"FAILED","data":{},"message":"Password not provided"}'
post_endpoint "/api/change_password" "password=$PASSWORD2" '{"api_status":"OK","data":{}}'

post_endpoint "/api/login" "login=$LOGIN&password=$PASSWORD2" '{"api_status":"OK","data":{},"message":"Logged in successfully, cookie set"}'

post_endpoint "/api/login" "" '{"api_status":"FAILED","data":{},"message":"No username provided"}'
post_endpoint "/api/login" "login=$LOGIN" '{"api_status":"FAILED","data":{},"message":"No password provided"}'

get_endpoint "/api/logout" '{"api_status":"OK","data":{},"message":"Logged out successfully"}'


# Admin
post_endpoint "/api/login" "login=admin&password=admin" '{"api_status":"OK","data":{},"message":"Logged in successfully, cookie set"}'
post_endpoint "/api/sql" "query=SELECT id FROM Users WHERE login = \"admin\";" '{"api_status":"OK","data":[[1]]}'



rm "$COOKIE_JAR"
summary