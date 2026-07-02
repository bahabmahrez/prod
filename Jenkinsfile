pipeline {
  agent any

  options {
    timestamps()
    disableConcurrentBuilds()
  }

  environment {
    CI = 'true'
  }

  stages {
    stage('Backend Install') {
      steps {
        dir('backend') {
          runCommand('npm ci')
        }
      }
    }

    stage('Frontend Install') {
      steps {
        dir('frontend') {
          runCommand('npm ci')
        }
      }
    }

    stage('Frontend Build') {
      steps {
        dir('frontend') {
          runCommand('npm run build')
        }
      }
    }

    stage('Docker Compose Config') {
      steps {
        runCommand('docker compose config')
      }
    }

    stage('Docker Build') {
      steps {
        runCommand('docker compose build')
      }
    }
  }

  post {
    always {
      echo 'ProductWise CI pipeline finished.'
    }
  }
}

void runCommand(String command) {
  if (isUnix()) {
    sh command
  } else {
    bat command
  }
}
